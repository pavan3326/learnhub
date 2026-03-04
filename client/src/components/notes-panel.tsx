import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StickyNote, Plus, Trash2, Save, X, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LearnerNote {
  noteId: string;
  userId: string;
  unitId: string | null;
  lessonId: string | null;
  content: string;
  highlightText: string | null;
  noteType: string;
  createdAt: string;
  updatedAt: string;
}

interface NotesPanelProps {
  unitId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function NotesPanel({ unitId, isOpen, onClose }: NotesPanelProps) {
  const { toast } = useToast();
  const [newNote, setNewNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  const { data: notes = [], isLoading } = useQuery<LearnerNote[]>({
    queryKey: [`/api/learner/notes?unitId=${unitId}`],
    enabled: isOpen && !!unitId,
  });

  const createMutation = useMutation({
    mutationFn: (content: string) =>
      apiRequest("POST", "/api/learner/notes", {
        unitId,
        content,
        noteType: "note",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/learner/notes?unitId=${unitId}`] });
      setNewNote("");
      toast({ title: "Note saved" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ noteId, content }: { noteId: string; content: string }) =>
      apiRequest("PUT", `/api/learner/notes/${noteId}`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/learner/notes?unitId=${unitId}`] });
      setEditingId(null);
      toast({ title: "Note updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (noteId: string) =>
      apiRequest("DELETE", `/api/learner/notes/${noteId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/learner/notes?unitId=${unitId}`] });
      toast({ title: "Note deleted" });
    },
  });

  if (!isOpen) return null;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="w-80 border-l bg-background flex flex-col h-full shrink-0">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Notes</h3>
          <span className="text-xs text-muted-foreground">({notes.length})</span>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7" aria-label="Close notes panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* New note input */}
      <div className="p-3 border-b space-y-2">
        <Textarea
          placeholder="Add a note..."
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          className="min-h-[80px] text-sm resize-none"
        />
        <Button
          size="sm"
          className="w-full gap-1"
          disabled={!newNote.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate(newNote.trim())}
        >
          {createMutation.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Plus className="h-3 w-3" />
          )}
          Add Note
        </Button>
      </div>

      {/* Notes list */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="p-4 text-sm text-muted-foreground text-center">Loading notes...</div>
        ) : notes.length === 0 ? (
          <div className="p-6 text-center">
            <StickyNote className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No notes yet</p>
            <p className="text-xs text-muted-foreground mt-1">Add notes as you learn</p>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {notes.map((note: LearnerNote) => (
              <Card key={note.noteId} className="shadow-sm">
                <CardContent className="p-3">
                  {editingId === note.noteId ? (
                    <div className="space-y-2">
                      <Textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="min-h-[60px] text-sm resize-none"
                      />
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="default"
                          className="flex-1 gap-1 h-7 text-xs"
                          onClick={() => updateMutation.mutate({ noteId: note.noteId, content: editContent })}
                          disabled={updateMutation.isPending}
                        >
                          <Save className="h-3 w-3" />
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p
                        className="text-sm whitespace-pre-wrap cursor-pointer hover:bg-muted/50 rounded p-1 -m-1 transition-colors"
                        onClick={() => {
                          setEditingId(note.noteId);
                          setEditContent(note.content);
                        }}
                      >
                        {note.content}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-muted-foreground">{formatDate(note.createdAt)}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(note.noteId)}
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
