/**
 * SCORM 1.2 Runtime API Implementation
 * 
 * This class implements the SCORM 1.2 API that SCORM content packages expect
 * to find on window.API. It intercepts LMS* calls from the SCORM content
 * and syncs data with the LearnHub backend.
 */

export interface ScormRuntimeConfig {
  unitId: string;
  packageId: string;
  apiBaseUrl?: string;
  onStatusChange?: (status: string) => void;
  onComplete?: () => void;
  onScoreChange?: (score: number) => void;
}

type CmiDataMap = Record<string, string>;

export class ScormRuntime {
  private initialized = false;
  private finished = false;
  private cmiData: CmiDataMap = {};
  private config: ScormRuntimeConfig;
  private lastError = "0";
  private dirty = false;
  private commitTimer: ReturnType<typeof setTimeout> | null = null;

  // SCORM 1.2 error codes
  private static readonly ERROR_NONE = "0";
  private static readonly ERROR_GENERAL = "101";
  private static readonly ERROR_NOT_INITIALIZED = "301";
  private static readonly ERROR_ALREADY_INITIALIZED = "302";
  private static readonly ERROR_AFTER_FINISH = "303";
  private static readonly ERROR_INVALID_SET = "401";
  private static readonly ERROR_ELEMENT_NOT_FOUND = "401";
  private static readonly ERROR_NOT_IMPLEMENTED = "402";
  private static readonly ERROR_READ_ONLY = "403";
  private static readonly ERROR_WRITE_ONLY = "404";

  // Read-only CMI elements
  private static readonly READ_ONLY_ELEMENTS = new Set([
    "cmi.core._children",
    "cmi.core.student_id",
    "cmi.core.student_name",
    "cmi.core.credit",
    "cmi.core.entry",
    "cmi.core.total_time",
    "cmi.core.lesson_mode",
    "cmi.launch_data",
    "cmi.comments_from_lms",
    "cmi.student_data._children",
    "cmi.student_data.mastery_score",
    "cmi.student_data.max_time_allowed",
    "cmi.student_data.time_limit_action",
  ]);

  // Write-only CMI elements
  private static readonly WRITE_ONLY_ELEMENTS = new Set([
    "cmi.core.session_time",
    "cmi.core.exit",
  ]);

  constructor(config: ScormRuntimeConfig) {
    this.config = config;

    // Initialize default CMI data model
    this.cmiData = {
      "cmi.core._children": "student_id,student_name,lesson_location,credit,lesson_status,entry,score,total_time,lesson_mode,exit,session_time",
      "cmi.core.student_id": "",
      "cmi.core.student_name": "",
      "cmi.core.lesson_location": "",
      "cmi.core.credit": "credit",
      "cmi.core.lesson_status": "not attempted",
      "cmi.core.entry": "ab-initio",
      "cmi.core.score._children": "raw,min,max",
      "cmi.core.score.raw": "",
      "cmi.core.score.max": "100",
      "cmi.core.score.min": "0",
      "cmi.core.total_time": "0000:00:00",
      "cmi.core.lesson_mode": "normal",
      "cmi.core.exit": "",
      "cmi.core.session_time": "0000:00:00",
      "cmi.suspend_data": "",
      "cmi.launch_data": "",
      "cmi.comments": "",
      "cmi.comments_from_lms": "",
    };
  }

  /**
   * Load saved runtime data from server (for resume support)
   */
  async loadFromServer(): Promise<void> {
    try {
      const response = await fetch(
        `/api/learner/scorm/${this.config.unitId}/initialize`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": this.getUserId(),
          },
          body: JSON.stringify({ packageId: this.config.packageId }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        const rd = result.runtimeData;

        if (result.isResume && rd) {
          // Restore saved CMI data
          if (rd.lessonStatus) this.cmiData["cmi.core.lesson_status"] = rd.lessonStatus;
          if (rd.lessonLocation) this.cmiData["cmi.core.lesson_location"] = rd.lessonLocation;
          if (rd.scoreRaw !== null && rd.scoreRaw !== undefined) this.cmiData["cmi.core.score.raw"] = String(rd.scoreRaw);
          if (rd.scoreMax !== null) this.cmiData["cmi.core.score.max"] = String(rd.scoreMax);
          if (rd.scoreMin !== null) this.cmiData["cmi.core.score.min"] = String(rd.scoreMin);
          if (rd.totalTime) this.cmiData["cmi.core.total_time"] = rd.totalTime;
          if (rd.suspendData) this.cmiData["cmi.suspend_data"] = rd.suspendData;
          this.cmiData["cmi.core.entry"] = "resume";

          // Restore any additional CMI data
          if (rd.cmiData && typeof rd.cmiData === "object") {
            for (const [key, value] of Object.entries(rd.cmiData)) {
              if (typeof value === "string" && !ScormRuntime.READ_ONLY_ELEMENTS.has(key)) {
                this.cmiData[key] = value;
              }
            }
          }
        }
      }
    } catch (error) {
      console.warn("Failed to load SCORM runtime data:", error);
    }
  }

  /**
   * Get the current user ID from the page
   */
  private getUserId(): string {
    // Try to get from stored auth context
    try {
      const stored = localStorage.getItem("lms_user");
      if (stored) {
        const user = JSON.parse(stored);
        return user.id || user.userId || "";
      }
    } catch {
      // ignore
    }
    return "";
  }

  // ==================== SCORM 1.2 API ====================

  /**
   * LMSInitialize("") - Called by SCORM content to start a session
   */
  LMSInitialize(param: string): string {
    if (this.initialized) {
      this.lastError = ScormRuntime.ERROR_ALREADY_INITIALIZED;
      return "false";
    }
    if (this.finished) {
      this.lastError = ScormRuntime.ERROR_AFTER_FINISH;
      return "false";
    }

    this.initialized = true;
    this.lastError = ScormRuntime.ERROR_NONE;

    // If status is "not attempted", set to "incomplete"
    if (this.cmiData["cmi.core.lesson_status"] === "not attempted") {
      this.cmiData["cmi.core.lesson_status"] = "incomplete";
      this.dirty = true;
    }

    return "true";
  }

  /**
   * LMSFinish("") - Called by SCORM content to end a session
   */
  LMSFinish(param: string): string {
    if (!this.initialized) {
      this.lastError = ScormRuntime.ERROR_NOT_INITIALIZED;
      return "false";
    }
    if (this.finished) {
      this.lastError = ScormRuntime.ERROR_AFTER_FINISH;
      return "false";
    }

    // Add session time to total time
    this.addSessionTime();

    // Commit any pending data
    this.syncToServer("finish");

    this.initialized = false;
    this.finished = true;
    this.lastError = ScormRuntime.ERROR_NONE;

    return "true";
  }

  /**
   * LMSGetValue(element) - Read a CMI data element
   */
  LMSGetValue(element: string): string {
    if (!this.initialized) {
      this.lastError = ScormRuntime.ERROR_NOT_INITIALIZED;
      return "";
    }

    if (ScormRuntime.WRITE_ONLY_ELEMENTS.has(element)) {
      this.lastError = ScormRuntime.ERROR_WRITE_ONLY;
      return "";
    }

    const value = this.cmiData[element];
    if (value !== undefined) {
      this.lastError = ScormRuntime.ERROR_NONE;
      return value;
    }

    // Handle dynamic elements (interactions, objectives)
    if (element.startsWith("cmi.interactions.") || element.startsWith("cmi.objectives.")) {
      this.lastError = ScormRuntime.ERROR_NONE;
      return this.cmiData[element] || "";
    }

    this.lastError = ScormRuntime.ERROR_ELEMENT_NOT_FOUND;
    return "";
  }

  /**
   * LMSSetValue(element, value) - Write a CMI data element
   */
  LMSSetValue(element: string, value: string): string {
    if (!this.initialized) {
      this.lastError = ScormRuntime.ERROR_NOT_INITIALIZED;
      return "false";
    }

    if (ScormRuntime.READ_ONLY_ELEMENTS.has(element)) {
      this.lastError = ScormRuntime.ERROR_READ_ONLY;
      return "false";
    }

    const oldValue = this.cmiData[element];
    this.cmiData[element] = value;
    this.dirty = true;
    this.lastError = ScormRuntime.ERROR_NONE;

    // Trigger callbacks on status change
    if (element === "cmi.core.lesson_status" && oldValue !== value) {
      this.config.onStatusChange?.(value);
      if (value === "completed" || value === "passed") {
        this.config.onComplete?.();
      }
    }

    if (element === "cmi.core.score.raw" && oldValue !== value) {
      this.config.onScoreChange?.(parseInt(value) || 0);
    }

    // Debounce auto-commit
    this.scheduleCommit();

    return "true";
  }

  /**
   * LMSCommit("") - Persist current data
   */
  LMSCommit(param: string): string {
    if (!this.initialized) {
      this.lastError = ScormRuntime.ERROR_NOT_INITIALIZED;
      return "false";
    }

    this.syncToServer("commit");
    this.lastError = ScormRuntime.ERROR_NONE;
    return "true";
  }

  /**
   * LMSGetLastError() - Get last error code
   */
  LMSGetLastError(): string {
    return this.lastError;
  }

  /**
   * LMSGetErrorString(errorCode) - Get error description
   */
  LMSGetErrorString(errorCode: string): string {
    const errors: Record<string, string> = {
      "0": "No Error",
      "101": "General Exception",
      "301": "Not Initialized",
      "302": "Already Initialized",
      "303": "After Finish",
      "401": "Invalid Set Value",
      "402": "Not Implemented",
      "403": "Element Is Read Only",
      "404": "Element Is Write Only",
    };
    return errors[errorCode] || "Unknown Error";
  }

  /**
   * LMSGetDiagnostic(errorCode) - Get diagnostic info
   */
  LMSGetDiagnostic(errorCode: string): string {
    return this.LMSGetErrorString(errorCode);
  }

  // ==================== Internal Methods ====================

  /**
   * Schedule a debounced commit to the server
   */
  private scheduleCommit(): void {
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
    }
    this.commitTimer = setTimeout(() => {
      if (this.dirty && this.initialized) {
        this.syncToServer("commit");
      }
    }, 2000); // 2 second debounce
  }

  /**
   * Add session time to total time
   */
  private addSessionTime(): void {
    const sessionTime = this.cmiData["cmi.core.session_time"] || "0000:00:00";
    const totalTime = this.cmiData["cmi.core.total_time"] || "0000:00:00";
    this.cmiData["cmi.core.total_time"] = this.addScormTimes(totalTime, sessionTime);
  }

  /**
   * Add two SCORM time strings (HHHH:MM:SS)
   */
  private addScormTimes(time1: string, time2: string): string {
    const parse = (t: string) => {
      const parts = t.split(":");
      return {
        h: parseInt(parts[0]) || 0,
        m: parseInt(parts[1]) || 0,
        s: parseInt(parts[2]) || 0,
      };
    };

    const t1 = parse(time1);
    const t2 = parse(time2);

    let seconds = t1.s + t2.s;
    let minutes = t1.m + t2.m + Math.floor(seconds / 60);
    let hours = t1.h + t2.h + Math.floor(minutes / 60);
    seconds = seconds % 60;
    minutes = minutes % 60;

    return `${String(hours).padStart(4, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  /**
   * Sync current CMI data to the LearnHub server
   */
  private async syncToServer(action: "commit" | "finish"): Promise<void> {
    if (!this.dirty && action === "commit") return;

    const endpoint = action === "finish"
      ? `/api/learner/scorm/${this.config.unitId}/finish`
      : `/api/learner/scorm/${this.config.unitId}/commit`;

    try {
      await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": this.getUserId(),
        },
        body: JSON.stringify({
          packageId: this.config.packageId,
          cmiData: { ...this.cmiData },
        }),
      });
      this.dirty = false;
    } catch (error) {
      console.error(`SCORM ${action} sync error:`, error);
    }
  }

  /**
   * Install this runtime on a window object so SCORM content can find it.
   * Creates window.API for SCORM 1.2
   */
  installOnWindow(targetWindow: Window): void {
    const api = {
      LMSInitialize: this.LMSInitialize.bind(this),
      LMSFinish: this.LMSFinish.bind(this),
      LMSGetValue: this.LMSGetValue.bind(this),
      LMSSetValue: this.LMSSetValue.bind(this),
      LMSCommit: this.LMSCommit.bind(this),
      LMSGetLastError: this.LMSGetLastError.bind(this),
      LMSGetErrorString: this.LMSGetErrorString.bind(this),
      LMSGetDiagnostic: this.LMSGetDiagnostic.bind(this),
    };

    // SCORM 1.2 looks for window.API on the opener or parent chain
    (targetWindow as any).API = api;
  }

  /**
   * Clean up: cancel pending timers
   */
  destroy(): void {
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }
    // Do a final sync if needed
    if (this.dirty && this.initialized) {
      this.syncToServer("commit");
    }
  }

  /**
   * Get current lesson status
   */
  getLessonStatus(): string {
    return this.cmiData["cmi.core.lesson_status"] || "not attempted";
  }

  /**
   * Get current score
   */
  getScore(): number | null {
    const raw = this.cmiData["cmi.core.score.raw"];
    return raw ? parseInt(raw) : null;
  }
}
