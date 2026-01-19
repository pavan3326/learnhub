import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Search, HelpCircle, BookOpen, MessageCircle } from "lucide-react";
import { useState, useMemo } from "react";

interface FAQ {
  faqId: string;
  question: string;
  answer: string;
  category: string | null;
  orderIndex: number;
  status: string;
}

interface GlossaryTerm {
  termId: string;
  term: string;
  definition: string;
  relatedTerms: string[] | null;
  status: string;
}

export default function LearnerHelp() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("faqs");

  const { data: faqs, isLoading: faqsLoading } = useQuery<FAQ[]>({
    queryKey: ["/api/cms/faqs"],
  });

  const { data: glossary, isLoading: glossaryLoading } = useQuery<GlossaryTerm[]>({
    queryKey: ["/api/cms/glossary-terms"],
  });

  const publishedFaqs = useMemo(() => {
    return (faqs || []).filter(f => f.status === "published");
  }, [faqs]);

  const publishedGlossary = useMemo(() => {
    return (glossary || []).filter(g => g.status === "published");
  }, [glossary]);

  const filteredFaqs = useMemo(() => {
    if (!search) return publishedFaqs;
    const searchLower = search.toLowerCase();
    return publishedFaqs.filter(
      (faq) =>
        faq.question.toLowerCase().includes(searchLower) ||
        faq.answer.toLowerCase().includes(searchLower) ||
        faq.category?.toLowerCase().includes(searchLower)
    );
  }, [publishedFaqs, search]);

  const filteredGlossary = useMemo(() => {
    if (!search) return publishedGlossary;
    const searchLower = search.toLowerCase();
    return publishedGlossary.filter(
      (term) =>
        term.term.toLowerCase().includes(searchLower) ||
        term.definition.toLowerCase().includes(searchLower)
    );
  }, [publishedGlossary, search]);

  const faqCategories = useMemo(() => {
    const cats = new Set(filteredFaqs.map((f) => f.category).filter(Boolean));
    return Array.from(cats) as string[];
  }, [filteredFaqs]);

  const sortedGlossary = useMemo(() => {
    return [...filteredGlossary].sort((a, b) => a.term.localeCompare(b.term));
  }, [filteredGlossary]);

  const alphabetGroups = useMemo(() => {
    const groups: Record<string, GlossaryTerm[]> = {};
    sortedGlossary.forEach((term) => {
      const letter = term.term[0].toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(term);
    });
    return groups;
  }, [sortedGlossary]);

  const isLoading = faqsLoading || glossaryLoading;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Help Center" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <HelpCircle className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">How can we help you?</h1>
            <p className="text-muted-foreground">
              Search our FAQs and glossary for quick answers
            </p>
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search FAQs and glossary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-12 text-base"
              data-testid="input-search-help"
            />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start mb-6">
              <TabsTrigger value="faqs" className="gap-2" data-testid="tab-faqs">
                <MessageCircle className="h-4 w-4" />
                FAQs
                {publishedFaqs.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {publishedFaqs.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="glossary" className="gap-2" data-testid="tab-glossary">
                <BookOpen className="h-4 w-4" />
                Glossary
                {publishedGlossary.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {publishedGlossary.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="faqs" className="space-y-6">
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : filteredFaqs.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <MessageCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-1">No FAQs found</h3>
                    <p className="text-muted-foreground">
                      {search
                        ? "Try adjusting your search terms"
                        : "No frequently asked questions available yet"}
                    </p>
                  </CardContent>
                </Card>
              ) : faqCategories.length > 0 ? (
                faqCategories.map((category) => (
                  <Card key={category}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Badge variant="outline">{category}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="multiple" className="w-full">
                        {filteredFaqs
                          .filter((f) => f.category === category)
                          .sort((a, b) => a.orderIndex - b.orderIndex)
                          .map((faq) => (
                            <AccordionItem
                              key={faq.faqId}
                              value={faq.faqId}
                              data-testid={`faq-item-${faq.faqId}`}
                            >
                              <AccordionTrigger className="text-left">
                                {faq.question}
                              </AccordionTrigger>
                              <AccordionContent className="text-muted-foreground">
                                {faq.answer}
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="pt-6">
                    <Accordion type="multiple" className="w-full">
                      {filteredFaqs
                        .sort((a, b) => a.orderIndex - b.orderIndex)
                        .map((faq) => (
                          <AccordionItem
                            key={faq.faqId}
                            value={faq.faqId}
                            data-testid={`faq-item-${faq.faqId}`}
                          >
                            <AccordionTrigger className="text-left">
                              {faq.question}
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground">
                              {faq.answer}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                    </Accordion>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="glossary" className="space-y-4">
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : sortedGlossary.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-1">No terms found</h3>
                    <p className="text-muted-foreground">
                      {search
                        ? "Try adjusting your search terms"
                        : "No glossary terms available yet"}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                Object.entries(alphabetGroups).map(([letter, terms]) => (
                  <Card key={letter}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-2xl font-bold text-primary">
                        {letter}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {terms.map((term) => (
                        <div
                          key={term.termId}
                          className="border-b last:border-0 pb-4 last:pb-0"
                          data-testid={`glossary-term-${term.termId}`}
                        >
                          <h4 className="font-semibold mb-1">{term.term}</h4>
                          <p className="text-muted-foreground text-sm">
                            {term.definition}
                          </p>
                          {term.relatedTerms && term.relatedTerms.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              <span className="text-xs text-muted-foreground">
                                Related:
                              </span>
                              {term.relatedTerms.map((related) => (
                                <Badge key={related} variant="secondary" className="text-xs">
                                  {related}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
