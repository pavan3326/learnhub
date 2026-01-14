import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  FileCheck,
  Clock,
  AlertCircle,
  Plus,
  Trash2,
  GripVertical,
  HelpCircle,
  CheckCircle,
  X,
} from "lucide-react";

interface CMSAssessment {
  assessmentId: string;
  assessmentKey: string;
  title: string;
  description: string | null;
  assessmentType: string;
  timeLimitMins: number | null;
  maxAttempts: number | null;
  passScorePercent: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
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

function getStatusBadge(status: string) {
  switch (status) {
    case "published":
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"><FileCheck className="h-3 w-3 mr-1" />Published</Badge>;
    case "in_review":
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"><Clock className="h-3 w-3 mr-1" />In Review</Badge>;
    default:
      return <Badge variant="secondary"><AlertCircle className="h-3 w-3 mr-1" />Draft</Badge>;
  }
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
  const [questionType, setQuestionType] = useState("multiple_choice");
  const [explanation, setExplanation] = useState("");
  const [points, setPoints] = useState(1);
  const [options, setOptions] = useState([
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async () => {
      const questionKey = `Q-${Date.now()}`;
      const questionRes = await apiRequest("POST", "/api/cms/questions", {
        questionText,
        questionKey,
        questionType,
        explanation: explanation || null,
        points,
      }) as Response;
      const question = await questionRes.json();
      
      for (let i = 0; i < options.length; i++) {
        if (options[i].text.trim()) {
          await apiRequest("POST", `/api/cms/questions/${question.questionId}/options`, {
            optionText: options[i].text,
            isCorrect: options[i].isCorrect,
            orderIndex: i,
          });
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
    setQuestionType("multiple_choice");
    setExplanation("");
    setPoints(1);
    setOptions([
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ]);
  };

  const handleOptionChange = (index: number, text: string) => {
    const newOptions = [...options];
    newOptions[index].text = text;
    setOptions(newOptions);
  };

  const handleCorrectChange = (index: number) => {
    const newOptions = options.map((opt, i) => ({
      ...opt,
      isCorrect: i === index,
    }));
    setOptions(newOptions);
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
              placeholder="Enter your question..."
              data-testid="input-question-text"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Question Type</Label>
              <Select value={questionType} onValueChange={setQuestionType}>
                <SelectTrigger data-testid="select-question-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                  <SelectItem value="true_false">True/False</SelectItem>
                  <SelectItem value="short_answer">Short Answer</SelectItem>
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

          {(questionType === "multiple_choice" || questionType === "true_false") && (
            <div className="space-y-2">
              <Label>Answer Options</Label>
              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Checkbox
                      checked={opt.isCorrect}
                      onCheckedChange={() => handleCorrectChange(idx)}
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
              <p className="text-xs text-muted-foreground">Check the box for the correct answer</p>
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
    <div className="p-6 space-y-6" data-testid="cms-assessment-detail">
      <div className="flex items-center gap-4">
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
            {getStatusBadge(assessment.status)}
          </div>
          <p className="text-muted-foreground">{assessment.assessmentKey}</p>
        </div>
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
    </div>
  );
}
