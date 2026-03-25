import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Plus,
  Trash2,
  GripVertical,
  HelpCircle,
  CheckCircle,
  X,
  Edit,
} from "lucide-react";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { CommentsPanel } from "@/components/cms/comments-panel";

interface CMSAssessment {
  assessmentId: string;
  assessmentKey: string;
  title: string;
  description: string | null;
  assessmentType: string;
  timeLimitMins: number | null;
  maxAttempts: number | null;
  passScorePercent: number | null;
  questionPoolSize: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: string | null;
  status: string;
}

interface CMSQuestionOption {
  optionId: string;
  questionId: string;
  optionText: string;
  isCorrect: boolean;
  orderIndex: number;
}

interface CMSQuestion {
  questionId: string;
  questionKey: string;
  questionType: string;
  questionText: string;
  explanation: string | null;
  points: number;
  options?: CMSQuestionOption[];
  orderIndex?: number;
}


function QuestionCard({ 
  question, 
  onRemove, 
  isRemoving 
}: { 
  question: CMSQuestion; 
  onRemove: () => void;
  isRemoving: boolean;
}) {
  const correctOptions = question.options?.filter(o => o.isCorrect) || [];
  
  return (
    <Card data-testid={`question-${question.questionId}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-2 py-3">
        <div className="flex items-start gap-3">
          <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab mt-1" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <HelpCircle className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline" className="text-xs">{question.questionType}</Badge>
              <Badge variant="secondary" className="text-xs">{question.points} pts</Badge>
            </div>
            <p className="font-medium">{question.questionText}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={isRemoving}
          data-testid={`button-remove-question-${question.questionId}`}
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </CardHeader>
      {question.options && question.options.length > 0 && (
        <CardContent className="pt-0">
          <div className="space-y-1 pl-8">
            {question.options.map((opt, idx) => (
              <div 
                key={opt.optionId} 
                className={`flex items-center gap-2 p-2 rounded text-sm ${opt.isCorrect ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-400' : ''}`}
              >
                {opt.isCorrect ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <X className="h-4 w-4 text-muted-foreground" />
                )}
                <span>{opt.optionText}</span>
              </div>
            ))}
          </div>
          {question.explanation && (
            <div className="mt-3 pl-8 p-2 bg-muted rounded text-sm">
              <span className="font-medium">Explanation:</span> {question.explanation}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

function CreateQuestionDialog({ 
  assessmentId, 
  onSuccess, 
  existingQuestionCount 
}: { 
  assessmentId: string; 
  onSuccess: () => void;
  existingQuestionCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [questionType, setQuestionType] = useState("single_choice");
  const [explanation, setExplanation] = useState("");
  const [points, setPoints] = useState(1);
  const [options, setOptions] = useState([
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);
  // fill_blank
  const [blankAnswer, setBlankAnswer] = useState("");
  const [acceptableAnswers, setAcceptableAnswers] = useState("");
  // matching
  const [matchPairs, setMatchPairs] = useState([
    { left: "", right: "" },
    { left: "", right: "" },
    { left: "", right: "" },
  ]);
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async () => {
      const questionKey = `Q-${Date.now()}`;

      // Build metadata for special types
      const metadata: Record<string, any> = {};
      if (questionType === "fill_blank") {
        metadata.blankAnswer = blankAnswer.trim();
        if (acceptableAnswers.trim()) {
          metadata.acceptableAnswers = acceptableAnswers.split(",").map(a => a.trim()).filter(Boolean);
        }
      } else if (questionType === "matching") {
        metadata.matchPairs = matchPairs.filter(p => p.left.trim() && p.right.trim());
      }

      const question = await apiRequest("POST", "/api/cms/questions", {
        questionText,
        questionKey,
        questionType,
        explanation: explanation || null,
        points,
        metadata,
      }) as { questionId: string };
      
      // Create options for option-based types
      if (["single_choice", "multi_choice", "true_false"].includes(questionType)) {
        for (let i = 0; i < options.length; i++) {
          if (options[i].text.trim()) {
            await apiRequest("POST", `/api/cms/questions/${question.questionId}/options`, {
              optionText: options[i].text,
              isCorrect: options[i].isCorrect,
              orderIndex: i,
            });
          }
        }
      }
      
      await apiRequest("POST", `/api/cms/assessments/${assessmentId}/questions`, {
        questionId: question.questionId,
        orderIndex: existingQuestionCount,
      });
      
      return question;
    },
    onSuccess: () => {
      toast({ title: "Question created" });
      setOpen(false);
      resetForm();
      onSuccess();
    },
    onError: () => {
      toast({ title: "Failed to create question", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setQuestionText("");
    setQuestionType("single_choice");
    setExplanation("");
    setPoints(1);
    setOptions([
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ]);
    setBlankAnswer("");
    setAcceptableAnswers("");
    setMatchPairs([{ left: "", right: "" }, { left: "", right: "" }, { left: "", right: "" }]);
  };

  const handleOptionChange = (index: number, text: string) => {
    const newOptions = [...options];
    newOptions[index].text = text;
    setOptions(newOptions);
  };

  const handleCorrectChange = (index: number, isMulti: boolean) => {
    if (isMulti) {
      const newOptions = [...options];
      newOptions[index].isCorrect = !newOptions[index].isCorrect;
      setOptions(newOptions);
    } else {
      const newOptions = options.map((opt, i) => ({
        ...opt,
        isCorrect: i === index,
      }));
      setOptions(newOptions);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-question">
          <Plus className="h-4 w-4 mr-2" />
          Add Question
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Question</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Question Text</Label>
            <Textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={questionType === "fill_blank" ? "Enter question with ___ for the blank..." : "Enter your question..."}
              data-testid="input-question-text"
            />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Question Type</Label>
              <Select value={questionType} onValueChange={(v) => { setQuestionType(v); }}>
                <SelectTrigger data-testid="select-question-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="single_choice">Single Choice</SelectItem>
                  <SelectItem value="multi_choice">Multiple Choice (multi-select)</SelectItem>
                  <SelectItem value="true_false">True / False</SelectItem>
                  <SelectItem value="short_answer">Short Answer</SelectItem>
                  <SelectItem value="fill_blank">Fill in the Blank</SelectItem>
                  <SelectItem value="matching">Matching</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Points</Label>
              <Input
                type="number"
                min={1}
                value={points}
                onChange={(e) => setPoints(parseInt(e.target.value) || 1)}
                data-testid="input-points"
              />
            </div>
          </div>

          {/* Options for single_choice, multi_choice, true_false */}
          {(questionType === "single_choice" || questionType === "multi_choice" || questionType === "true_false") && (
            <div className="space-y-2">
              <Label>Answer Options</Label>
              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Checkbox
                      checked={opt.isCorrect}
                      onCheckedChange={() => handleCorrectChange(idx, questionType === "multi_choice")}
                      data-testid={`checkbox-correct-${idx}`}
                    />
                    <Input
                      value={opt.text}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1"
                      data-testid={`input-option-${idx}`}
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {questionType === "multi_choice" 
                  ? "Check ALL correct answers" 
                  : "Check the box for the correct answer"}
              </p>
            </div>
          )}

          {/* Fill in the Blank */}
          {questionType === "fill_blank" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Correct Answer</Label>
                <Input
                  value={blankAnswer}
                  onChange={(e) => setBlankAnswer(e.target.value)}
                  placeholder="The exact correct answer..."
                  data-testid="input-blank-answer"
                />
              </div>
              <div className="space-y-2">
                <Label>Acceptable Alternatives (optional, comma-separated)</Label>
                <Input
                  value={acceptableAnswers}
                  onChange={(e) => setAcceptableAnswers(e.target.value)}
                  placeholder="e.g. answer1, answer2, answer3"
                  data-testid="input-acceptable-answers"
                />
                <p className="text-xs text-muted-foreground">
                  Case-insensitive matching. Include the primary answer above plus any alternative spellings.
                </p>
              </div>
            </div>
          )}

          {/* Matching */}
          {questionType === "matching" && (
            <div className="space-y-3">
              <Label>Match Pairs</Label>
              <p className="text-xs text-muted-foreground">Define left-right pairs. Learners will see left items and must match them to right items.</p>
              <div className="space-y-2">
                {matchPairs.map((pair, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      value={pair.left}
                      onChange={(e) => {
                        const newPairs = [...matchPairs];
                        newPairs[idx].left = e.target.value;
                        setMatchPairs(newPairs);
                      }}
                      placeholder={`Left item ${idx + 1}`}
                      className="flex-1"
                      data-testid={`input-match-left-${idx}`}
                    />
                    <span className="text-muted-foreground font-bold">→</span>
                    <Input
                      value={pair.right}
                      onChange={(e) => {
                        const newPairs = [...matchPairs];
                        newPairs[idx].right = e.target.value;
                        setMatchPairs(newPairs);
                      }}
                      placeholder={`Right item ${idx + 1}`}
                      className="flex-1"
                      data-testid={`input-match-right-${idx}`}
                    />
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMatchPairs([...matchPairs, { left: "", right: "" }])}
                data-testid="button-add-match-pair"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Pair
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <Label>Explanation (optional)</Label>
            <Textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain why the correct answer is correct..."
              data-testid="input-explanation"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button 
            onClick={() => createMutation.mutate()} 
            disabled={!questionText.trim() || createMutation.isPending}
            data-testid="button-create-question"
          >
            {createMutation.isPending ? "Creating..." : "Create Question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CMSAssessmentDetail() {
  const [, params] = useRoute("/cms/assessments/:id");
  const assessmentId = params?.id;
  const { toast } = useToast();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    assessmentKey: "",
    description: "",
    assessmentType: "quiz",
    timeLimitMins: "",
    maxAttempts: "",
    passScorePercent: "",
    questionPoolSize: "",
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsMode: "after_submit",
  });

  const { data: assessment, isLoading } = useQuery<CMSAssessment>({
    queryKey: ["/api/cms/assessments", assessmentId],
    enabled: !!assessmentId,
  });

  const { data: questions = [], isLoading: questionsLoading } = useQuery<CMSQuestion[]>({
    queryKey: ["/api/cms/assessments", assessmentId, "questions"],
    enabled: !!assessmentId,
  });

  const removeQuestionMutation = useMutation({
    mutationFn: async (questionId: string) => {
      return apiRequest("DELETE", `/api/cms/assessments/${assessmentId}/questions/${questionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments", assessmentId, "questions"] });
      toast({ title: "Question removed" });
    },
  });

  const updateAssessmentMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      return apiRequest("PUT", `/api/cms/assessments/${assessmentId}`, {
        title: data.title,
        assessmentKey: data.assessmentKey,
        description: data.description || null,
        assessmentType: data.assessmentType,
        timeLimitMins: data.timeLimitMins ? parseInt(data.timeLimitMins) : null,
        maxAttempts: data.maxAttempts ? parseInt(data.maxAttempts) : null,
        passScorePercent: data.passScorePercent ? parseInt(data.passScorePercent) : null,
        questionPoolSize: data.questionPoolSize ? parseInt(data.questionPoolSize) : null,
        shuffleQuestions: data.shuffleQuestions,
        shuffleOptions: data.shuffleOptions,
        showResultsMode: data.showResultsMode || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments"] });
      setShowEditDialog(false);
      toast({ title: "Assessment updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update assessment", description: error.message, variant: "destructive" });
    },
  });

  const openEditDialog = () => {
    if (assessment) {
      setEditForm({
        title: assessment.title || "",
        assessmentKey: assessment.assessmentKey || "",
        description: assessment.description || "",
        assessmentType: assessment.assessmentType || "quiz",
        timeLimitMins: assessment.timeLimitMins?.toString() || "",
        maxAttempts: assessment.maxAttempts?.toString() || "",
        passScorePercent: assessment.passScorePercent?.toString() || "",
        questionPoolSize: assessment.questionPoolSize?.toString() || "",
        shuffleQuestions: assessment.shuffleQuestions || false,
        shuffleOptions: assessment.shuffleOptions || false,
        showResultsMode: assessment.showResultsMode || "after_submit",
      });
      setShowEditDialog(true);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Assessment not found</p>
        <Link href="/cms/assessments">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Assessments
          </Button>
        </Link>
      </div>
    );
  }

  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 1), 0);

  return (
    <div className="flex flex-col h-full" data-testid="cms-assessment-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/assessments">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <HelpCircle className="h-6 w-6" />
            <h1 className="text-2xl font-semibold" data-testid="text-assessment-title">{assessment.title}</h1>
            <Badge variant="outline">{assessment.assessmentType}</Badge>
            <StatusWorkflow 
              entityType="assessments" 
              entityId={assessmentId!} 
              currentStatus={assessment.status}
              queryKey={["/api/cms/assessments", assessmentId]}
            />
          </div>
          <p className="text-muted-foreground">{assessment.assessmentKey}</p>
        </div>
        <Button variant="outline" data-testid="button-edit" onClick={openEditDialog}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Assessment
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assessment Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">Time Limit</label>
              <p className="text-muted-foreground">
                {assessment.timeLimitMins ? `${assessment.timeLimitMins} minutes` : "No limit"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Max Attempts</label>
              <p className="text-muted-foreground">
                {assessment.maxAttempts || "Unlimited"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Passing Score</label>
              <p className="text-muted-foreground">
                {assessment.passScorePercent ? `${assessment.passScorePercent}%` : "Not set"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Total Points</label>
              <p className="text-muted-foreground">{totalPoints}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Shuffle Questions</label>
              <p className="text-muted-foreground">{assessment.shuffleQuestions ? "Yes" : "No"}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Shuffle Options</label>
              <p className="text-muted-foreground">{assessment.shuffleOptions ? "Yes" : "No"}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Show Results</label>
              <p className="text-muted-foreground">{assessment.showResultsMode || "After Submit"}</p>
            </div>
          </div>
          {assessment.description && (
            <div className="mt-4">
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{assessment.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Questions ({questions.length})</CardTitle>
            <CardDescription>
              Manage questions in this assessment
            </CardDescription>
          </div>
          <CreateQuestionDialog 
            assessmentId={assessmentId!} 
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments", assessmentId, "questions"] })}
            existingQuestionCount={questions.length}
          />
        </CardHeader>
        <CardContent>
          {questionsLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : questions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <HelpCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No questions yet</p>
              <p className="text-sm">Add questions to build your assessment</p>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((question) => (
                <QuestionCard 
                  key={question.questionId}
                  question={question}
                  onRemove={() => removeQuestionMutation.mutate(question.questionId)}
                  isRemoving={removeQuestionMutation.isPending}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <CommentsPanel
        entityType="assessment"
        entityId={assessmentId!}
        title="Review Comments"
      />

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Assessment</DialogTitle>
            <DialogDescription>
              Update assessment settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="Assessment title"
                data-testid="input-edit-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-assessmentKey">Assessment Key</Label>
              <Input
                id="edit-assessmentKey"
                value={editForm.assessmentKey}
                onChange={(e) => setEditForm({ ...editForm, assessmentKey: e.target.value })}
                placeholder="assessment-key"
                data-testid="input-edit-assessment-key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="Describe the assessment..."
                data-testid="input-edit-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-type">Assessment Type</Label>
              <Select
                value={editForm.assessmentType}
                onValueChange={(value) => setEditForm({ ...editForm, assessmentType: value })}
              >
                <SelectTrigger id="edit-type" data-testid="select-edit-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quiz">Quiz</SelectItem>
                  <SelectItem value="exam">Exam</SelectItem>
                  <SelectItem value="practice">Practice</SelectItem>
                  <SelectItem value="survey">Survey</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-timeLimit">Time Limit (mins)</Label>
                <Input
                  id="edit-timeLimit"
                  type="number"
                  value={editForm.timeLimitMins}
                  onChange={(e) => setEditForm({ ...editForm, timeLimitMins: e.target.value })}
                  placeholder="e.g., 30"
                  data-testid="input-edit-time-limit"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-maxAttempts">Max Attempts</Label>
                <Input
                  id="edit-maxAttempts"
                  type="number"
                  value={editForm.maxAttempts}
                  onChange={(e) => setEditForm({ ...editForm, maxAttempts: e.target.value })}
                  placeholder="e.g., 3"
                  data-testid="input-edit-max-attempts"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-passScore">Pass Score (%)</Label>
                <Input
                  id="edit-passScore"
                  type="number"
                  value={editForm.passScorePercent}
                  onChange={(e) => setEditForm({ ...editForm, passScorePercent: e.target.value })}
                  placeholder="e.g., 70"
                  data-testid="input-edit-pass-score"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-questionPoolSize">Questions Per Attempt</Label>
              <Input
                id="edit-questionPoolSize"
                type="number"
                min="1"
                value={editForm.questionPoolSize}
                onChange={(e) => setEditForm({ ...editForm, questionPoolSize: e.target.value })}
                placeholder="Leave blank to show all questions"
                data-testid="input-edit-question-pool-size"
              />
              <p className="text-xs text-muted-foreground">
                Randomly selects this many questions from the total pool for each attempt. Leave blank to use all questions.
              </p>
            </div>
            <div className="space-y-3 border-t pt-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="edit-shuffleQuestions"
                  checked={editForm.shuffleQuestions}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, shuffleQuestions: !!checked })}
                />
                <Label htmlFor="edit-shuffleQuestions">Shuffle Questions</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  id="edit-shuffleOptions"
                  checked={editForm.shuffleOptions}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, shuffleOptions: !!checked })}
                />
                <Label htmlFor="edit-shuffleOptions">Shuffle Answer Options</Label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-showResults">Show Results Mode</Label>
                <Select
                  value={editForm.showResultsMode}
                  onValueChange={(value) => setEditForm({ ...editForm, showResultsMode: value })}
                >
                  <SelectTrigger id="edit-showResults">
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="after_submit">After Submit</SelectItem>
                    <SelectItem value="after_all_attempts">After All Attempts</SelectItem>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="immediately">Immediately Per Question</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={() => updateAssessmentMutation.mutate(editForm)}
              disabled={!editForm.title.trim() || updateAssessmentMutation.isPending}
              data-testid="button-save-assessment"
            >
              {updateAssessmentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
