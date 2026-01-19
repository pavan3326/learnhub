import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StickyNote, Plus, Trash2, Edit2, Save, X, Highlighter, Bookmark } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface LearnerNote {
  noteId: string;
  userId: string;
  lessonId: string | null;
  unitId: string | null;
  noteType: "note" | "highlight" | "bookmark";
  content: string;
  highlightText: string | null;
  highlightColor: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LearnerNotesProps {
  lessonId?: string;
  unitId?: string;
}

const noteTypeConfig = {
  note: { icon: StickyNote, label: "Note", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  highlight: { icon: Highlighter, label: "Highlight", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  bookmark: { icon: Bookmark, label: "Bookmark", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
};

export function LearnerNotes({ lessonId, unitId }: LearnerNotesProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [noteType, setNoteType] = useState<"note" | "highlight" | "bookmark">("note");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const { toast } = useToast();

  const queryParams = new URLSearchParams();
  if (lessonId) queryParams.set("lessonId", lessonId);
  if (unitId) queryParams.set("unitId", unitId);

  const { data: notes, isLoading } = useQuery<LearnerNote[]>({
    queryKey: ["/api/learner/notes", { lessonId, unitId }],
    enabled: !!(lessonId || unitId),
  });

  const notesQueryKey = ["/api/learner/notes", { lessonId, unitId }];

  const createMutation = useMutation({
    mutationFn: async (data: { content: string; noteType: string; lessonId?: string; unitId?: string }) => {
      return apiRequest("POST", "/api/learner/notes", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notesQueryKey });
      setNewNote("");
      setIsAdding(false);
      toast({ title: "Note saved" });
    },
    onError: () => {
      toast({ title: "Failed to save note", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ noteId, content }: { noteId: string; content: string }) => {
      return apiRequest("PUT", `/api/learner/notes/${noteId}`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notesQueryKey });
      setEditingId(null);
      toast({ title: "Note updated" });
    },
    onError: () => {
      toast({ title: "Failed to update note", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      return apiRequest("DELETE", `/api/learner/notes/${noteId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notesQueryKey });
      toast({ title: "Note deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete note", variant: "destructive" });
    },
  });

  const handleSaveNew = () => {
    if (!newNote.trim()) return;
    createMutation.mutate({
      content: newNote,
      noteType,
      lessonId,
      unitId,
    });
  };

  const handleUpdate = (noteId: string) => {
    if (!editContent.trim()) return;
    updateMutation.mutate({ noteId, content: editContent });
  };

  const startEditing = (note: LearnerNote) => {
    setEditingId(note.noteId);
    setEditContent(note.content);
  };

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <StickyNote className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Notes</h3>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4" data-testid="learner-notes">
      <div className="flex items-center gap-2 mb-4">
        <StickyNote className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Notes & Highlights</h3>
        {notes && notes.length > 0 && (
          <Badge variant="secondary" className="ml-auto">
            {notes.length}
          </Badge>
        )}
        {!isAdding && (
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setIsAdding(true)}
            data-testid="button-add-note"
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {isAdding && (
        <div className="mb-4 p-3 rounded-lg border bg-muted/30">
          <div className="flex gap-2 mb-2">
            {(["note", "highlight", "bookmark"] as const).map((type) => {
              const config = noteTypeConfig[type];
              const Icon = config.icon;
              return (
                <button
                  key={type}
                  onClick={() => setNoteType(type)}
                  className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${
                    noteType === type ? config.color : "bg-muted text-muted-foreground"
                  }`}
                  data-testid={`button-note-type-${type}`}
                >
                  <Icon className="h-3 w-3" />
                  {config.label}
                </button>
              );
            })}
          </div>
          <Textarea
            placeholder="Write your note..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            className="mb-2"
            rows={3}
            data-testid="textarea-new-note"
          />
          <div className="flex gap-2 justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsAdding(false);
                setNewNote("");
              }}
              data-testid="button-cancel-note"
            >
              <X className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={handleSaveNew}
              disabled={!newNote.trim() || createMutation.isPending}
              data-testid="button-save-note"
            >
              <Save className="h-4 w-4 mr-1" />
              Save
            </Button>
          </div>
        </div>
      )}

      {(!notes || notes.length === 0) && !isAdding ? (
        <div className="text-center py-4 text-muted-foreground">
          <StickyNote className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No notes yet</p>
          <p className="text-xs mt-1">Add notes to remember key points</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notes?.map((note) => {
            const config = noteTypeConfig[note.noteType] || noteTypeConfig.note;
            const Icon = config.icon;
            const isEditing = editingId === note.noteId;

            return (
              <div
                key={note.noteId}
                className="p-3 rounded-lg border"
                data-testid={`note-${note.noteId}`}
              >
                <div className="flex items-start gap-2 mb-2">
                  <div className={`px-1.5 py-0.5 rounded text-xs flex items-center gap-1 ${config.color}`}>
                    <Icon className="h-3 w-3" />
                    {config.label}
                  </div>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {format(new Date(note.createdAt), "MMM d, h:mm a")}
                  </span>
                </div>

                {note.highlightText && (
                  <div className="mb-2 p-2 rounded bg-yellow-100/50 dark:bg-yellow-900/20 border-l-2 border-yellow-400 text-sm italic">
                    "{note.highlightText}"
                  </div>
                )}

                {isEditing ? (
                  <div>
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={3}
                      className="mb-2"
                      data-testid="textarea-edit-note"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleUpdate(note.noteId)}
                        disabled={updateMutation.isPending}
                      >
                        <Save className="h-4 w-4 mr-1" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <p className="text-sm flex-1">{note.content}</p>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => startEditing(note)}
                        data-testid={`button-edit-note-${note.noteId}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deleteMutation.mutate(note.noteId)}
                        data-testid={`button-delete-note-${note.noteId}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
