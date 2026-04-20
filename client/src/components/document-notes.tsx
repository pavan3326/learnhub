import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  StickyNote,
  Trash2,
  Plus,
  FileText,
  MessageSquare,
  Highlighter,
  Send,
  BookOpen,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────
export interface DocumentNote {
  noteId: string;
  userId: string;
  unitId: string;
  blockIndex: number;
  pageNumber: number | null;
  noteType: "note" | "highlight" | "annotation";
  content: string;
  selectedText: string | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DocumentNotesProps {
  unitId: string;
  blockIndex: number;
  currentPage?: number;
  totalPages?: number;
  onClose?: () => void;
}

// ─── Color options for highlights ───────────────────────────────────────
const HIGHLIGHT_COLORS = [
  { label: "Yellow", value: "#fef08a", bg: "bg-yellow-200", border: "border-yellow-300" },
  { label: "Green", value: "#bbf7d0", bg: "bg-green-200", border: "border-green-300" },
  { label: "Blue", value: "#bfdbfe", bg: "bg-blue-200", border: "border-blue-300" },
  { label: "Pink", value: "#fbcfe8", bg: "bg-pink-200", border: "border-pink-300" },
  { label: "Orange", value: "#fed7aa", bg: "bg-orange-200", border: "border-orange-300" },
];

// ─── Document Notes Component ───────────────────────────────────────────
export function DocumentNotes({ unitId, blockIndex, currentPage, totalPages, onClose }: DocumentNotesProps) {
  const queryClient = useQueryClient();
  const [newNote, setNewNote] = useState("");
  const [noteType, setNoteType] = useState<"note" | "highlight" | "annotation">("note");
  const [selectedColor, setSelectedColor] = useState(HIGHLIGHT_COLORS[0].value);
  const [filterPage, setFilterPage] = useState<"all" | "current">("all");
  const [isAdding, setIsAdding] = useState(false);

  // ─── Fetch notes ──────────────────────────────────────────────────────
  const { data: notes = [], isLoading } = useQuery<DocumentNote[]>({
    queryKey: [`/api/learner/document-notes/${unitId}/${blockIndex}`],
    queryFn: async () => {
      return apiRequest("GET", `/api/learner/document-notes/${unitId}/${blockIndex}`) as Promise<DocumentNote[]>;
    },
  });

  // ─── Create note ─────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: async (data: { content: string; noteType: string; pageNumber: number | null; color: string | null }) => {
      return apiRequest("POST", `/api/learner/document-notes/${unitId}/${blockIndex}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/learner/document-notes/${unitId}/${blockIndex}`],
      });
      setNewNote("");
      setIsAdding(false);
    },
  });

  // ─── Delete note ──────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      return apiRequest("DELETE", `/api/learner/document-notes/${noteId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/learner/document-notes/${unitId}/${blockIndex}`],
      });
    },
  });

  // ─── Add note handler ────────────────────────────────────────────────
  const handleAddNote = useCallback(() => {
    if (!newNote.trim()) return;
    createMutation.mutate({
      content: newNote.trim(),
      noteType,
      pageNumber: currentPage || null,
      color: noteType === "highlight" ? selectedColor : null,
    });
  }, [newNote, noteType, currentPage, selectedColor, createMutation]);

  // ─── Filter notes ────────────────────────────────────────────────────
  const filteredNotes = filterPage === "current" && currentPage
    ? notes.filter((n: DocumentNote) => n.pageNumber === currentPage)
    : notes;

  const sortedNotes = filteredNotes.slice().sort((a: DocumentNote, b: DocumentNote) => {
    if (a.pageNumber && b.pageNumber) return a.pageNumber - b.pageNumber;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // ─── Note type icon ──────────────────────────────────────────────────
  const getNoteIcon = (type: string) => {
    switch (type) {
      case "highlight": return <Highlighter className="h-3.5 w-3.5" />;
      case "annotation": return <MessageSquare className="h-3.5 w-3.5" />;
      default: return <StickyNote className="h-3.5 w-3.5" />;
    }
  };

  return (
    <Card className="document-notes-panel border shadow-lg" data-testid="document-notes">
      <CardHeader className="py-3 px-4 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Document Notes
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {notes.length} note{notes.length !== 1 ? "s" : ""}
            </Badge>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 mt-2">
          <Button
            variant={filterPage === "all" ? "default" : "outline"}
            size="sm"
            className="h-6 text-xs px-2"
            onClick={() => setFilterPage("all")}
          >
            All Pages
          </Button>
          {currentPage && (
            <Button
              variant={filterPage === "current" ? "default" : "outline"}
              size="sm"
              className="h-6 text-xs px-2"
              onClick={() => setFilterPage("current")}
            >
              Page {currentPage}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Add note form */}
        <div className="p-3 border-b bg-muted/20">
          {isAdding ? (
            <div className="space-y-2">
              {/* Note type selector */}
              <div className="flex items-center gap-1">
                {([
                  { type: "note" as const, icon: StickyNote, label: "Note" },
                  { type: "highlight" as const, icon: Highlighter, label: "Highlight" },
                  { type: "annotation" as const, icon: MessageSquare, label: "Comment" },
                ]).map(({ type, icon: Icon, label }) => (
                  <Button
                    key={type}
                    variant={noteType === type ? "default" : "outline"}
                    size="sm"
                    className="h-7 text-xs px-2"
                    onClick={() => setNoteType(type)}
                  >
                    <Icon className="h-3 w-3 mr-1" />
                    {label}
                  </Button>
                ))}
              </div>

              {/* Color selector for highlights */}
              {noteType === "highlight" && (
                <div className="flex items-center gap-1">
                  {HIGHLIGHT_COLORS.map((color) => (
                    <button
                      key={color.value}
                      className={cn(
                        "w-6 h-6 rounded-full border-2 transition-all",
                        color.bg,
                        selectedColor === color.value ? `${color.border} ring-2 ring-primary ring-offset-1` : "border-transparent"
                      )}
                      onClick={() => setSelectedColor(color.value)}
                      title={color.label}
                    />
                  ))}
                </div>
              )}

              <Textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder={
                  noteType === "note"
                    ? "Add a note..."
                    : noteType === "highlight"
                    ? "What did you want to remember?"
                    : "Add a comment..."
                }
                className="min-h-[60px] text-sm resize-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleAddNote();
                }}
              />

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {currentPage ? `Page ${currentPage}` : "No page reference"}
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setIsAdding(false); setNewNote(""); }}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleAddNote}
                    disabled={!newNote.trim() || createMutation.isPending}
                  >
                    <Send className="h-3 w-3 mr-1" />
                    Save
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs"
              onClick={() => setIsAdding(true)}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Note{currentPage ? ` on Page ${currentPage}` : ""}
            </Button>
          )}
        </div>

        {/* Notes list */}
        <ScrollArea className="max-h-[400px]">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading notes...
            </div>
          ) : sortedNotes.length === 0 ? (
            <div className="p-6 text-center">
              <StickyNote className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
              <p className="text-sm text-muted-foreground">No notes yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Add notes, highlights, or comments while reading
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {sortedNotes.map((note: DocumentNote) => (
                <div
                  key={note.noteId}
                  className={cn(
                    "p-3 hover:bg-muted/30 transition-colors group",
                    note.noteType === "highlight" && note.color
                      ? "border-l-4"
                      : ""
                  )}
                  style={
                    note.noteType === "highlight" && note.color
                      ? { borderLeftColor: note.color }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      {getNoteIcon(note.noteType)}
                      {note.pageNumber && (
                        <Badge variant="outline" className="text-[10px] h-4 px-1">
                          p.{note.pageNumber}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteMutation.mutate(note.noteId)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </div>

                  {note.selectedText && (
                    <blockquote className="mt-1 pl-3 border-l-2 border-muted-foreground/30 text-xs text-muted-foreground italic">
                      "{note.selectedText}"
                    </blockquote>
                  )}

                  <p className="mt-1 text-sm leading-relaxed">{note.content}</p>

                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(note.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
