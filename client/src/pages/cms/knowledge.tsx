import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Plus, HelpCircle, BookOpen, Sparkles } from "lucide-react";
import type { CMSFaq, CMSGlossaryTerm, CMSFeature } from "@shared/schema";

export default function CMSKnowledge() {
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isFeatureOpen, setIsFeatureOpen] = useState(false);
  const { toast } = useToast();

  const { data: faqs, isLoading: faqsLoading } = useQuery<CMSFaq[]>({
    queryKey: ["/api/cms/faqs"],
  });

  const { data: glossary, isLoading: glossaryLoading } = useQuery<CMSGlossaryTerm[]>({
    queryKey: ["/api/cms/glossary"],
  });

  const { data: features, isLoading: featuresLoading } = useQuery<CMSFeature[]>({
    queryKey: ["/api/cms/features"],
  });

  const faqMutation = useMutation({
    mutationFn: async (data: { question: string; answer: string }) => {
      return await apiRequest("/api/cms/faqs", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/faqs"] });
      setIsFaqOpen(false);
      toast({ title: "FAQ created" });
    },
  });

  const glossaryMutation = useMutation({
    mutationFn: async (data: { term: string; termKey: string; definition: string }) => {
      return await apiRequest("/api/cms/glossary", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/glossary"] });
      setIsGlossaryOpen(false);
      toast({ title: "Term created" });
    },
  });

  const featureMutation = useMutation({
    mutationFn: async (data: { title: string; featureKey: string; description?: string }) => {
      return await apiRequest("/api/cms/features", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/features"] });
      setIsFeatureOpen(false);
      toast({ title: "Feature created" });
    },
  });

  const handleFaqCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    faqMutation.mutate({
      question: formData.get("question") as string,
      answer: formData.get("answer") as string,
    });
  };

  const handleGlossaryCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    glossaryMutation.mutate({
      term: formData.get("term") as string,
      termKey: formData.get("termKey") as string,
      definition: formData.get("definition") as string,
    });
  };

  const handleFeatureCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    featureMutation.mutate({
      title: formData.get("title") as string,
      featureKey: formData.get("featureKey") as string,
      description: formData.get("description") as string,
    });
  };

  const isLoading = faqsLoading || glossaryLoading || featuresLoading;

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="cms-knowledge">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Knowledge Base</h1>
        <p className="text-muted-foreground">Manage FAQs, glossary, and features</p>
      </div>

      <Tabs defaultValue="faqs">
        <TabsList>
          <TabsTrigger value="faqs" data-testid="tab-faqs">
            <HelpCircle className="h-4 w-4 mr-2" />
            FAQs
          </TabsTrigger>
          <TabsTrigger value="glossary" data-testid="tab-glossary">
            <BookOpen className="h-4 w-4 mr-2" />
            Glossary
          </TabsTrigger>
          <TabsTrigger value="features" data-testid="tab-features">
            <Sparkles className="h-4 w-4 mr-2" />
            Features
          </TabsTrigger>
        </TabsList>

        <TabsContent value="faqs" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Frequently asked questions</p>
            <Dialog open={isFaqOpen} onOpenChange={setIsFaqOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-faq">
                  <Plus className="h-4 w-4 mr-2" />
                  Add FAQ
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create FAQ</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleFaqCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="question">Question</Label>
                    <Textarea id="question" name="question" required placeholder="What is...?" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="answer">Answer</Label>
                    <Textarea id="answer" name="answer" required placeholder="The answer is..." rows={4} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsFaqOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={faqMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {faqs?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No FAQs yet</p>
              ) : (
                <Accordion type="single" collapsible className="w-full">
                  {faqs?.map((faq) => (
                    <AccordionItem key={faq.faqId} value={faq.faqId}>
                      <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                      <AccordionContent>{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="glossary" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Term definitions and explanations</p>
            <Dialog open={isGlossaryOpen} onOpenChange={setIsGlossaryOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-term">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Term
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Glossary Term</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleGlossaryCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="term">Term</Label>
                    <Input id="term" name="term" required placeholder="e.g., API" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="termKey">Term Key</Label>
                    <Input id="termKey" name="termKey" required placeholder="e.g., api" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="definition">Definition</Label>
                    <Textarea id="definition" name="definition" required placeholder="Define the term..." rows={4} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsGlossaryOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={glossaryMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {glossary?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No glossary terms yet</p>
              ) : (
                <div className="space-y-4">
                  {glossary?.map((term) => (
                    <div key={term.termId} className="border-b pb-4 last:border-b-0">
                      <h4 className="font-medium">{term.term}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{term.definition}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Product features and capabilities</p>
            <Dialog open={isFeatureOpen} onOpenChange={setIsFeatureOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-feature">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Feature
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Feature</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleFeatureCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" name="title" required placeholder="e.g., Real-time Collaboration" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="featureKey">Feature Key</Label>
                    <Input id="featureKey" name="featureKey" required placeholder="e.g., realtime-collab" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" placeholder="Describe the feature..." rows={4} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsFeatureOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={featureMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {features?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No features yet</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {features?.map((feature) => (
                    <Card key={feature.featureId} className="hover-elevate">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">{feature.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{feature.description || "No description"}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
