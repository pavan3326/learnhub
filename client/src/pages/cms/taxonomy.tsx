import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Plus, Tags, Target, Users } from "lucide-react";
import type { CMSTopic, CMSSkill, CMSRolePersona } from "@shared/schema";

export default function CMSTaxonomy() {
  const [isTopicOpen, setIsTopicOpen] = useState(false);
  const [isSkillOpen, setIsSkillOpen] = useState(false);
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const { toast } = useToast();

  const { data: topics, isLoading: topicsLoading } = useQuery<CMSTopic[]>({
    queryKey: ["/api/cms/topics"],
  });

  const { data: skills, isLoading: skillsLoading } = useQuery<CMSSkill[]>({
    queryKey: ["/api/cms/skills"],
  });

  const { data: personas, isLoading: personasLoading } = useQuery<CMSRolePersona[]>({
    queryKey: ["/api/cms/personas"],
  });

  const topicMutation = useMutation({
    mutationFn: async (data: { name: string; topicKey: string; description?: string }) => {
      return await apiRequest("/api/cms/topics", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/topics"] });
      setIsTopicOpen(false);
      toast({ title: "Topic created" });
    },
  });

  const skillMutation = useMutation({
    mutationFn: async (data: { name: string; skillKey: string; description?: string }) => {
      return await apiRequest("/api/cms/skills", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/skills"] });
      setIsSkillOpen(false);
      toast({ title: "Skill created" });
    },
  });

  const personaMutation = useMutation({
    mutationFn: async (data: { name: string; personaKey: string; description?: string }) => {
      return await apiRequest("/api/cms/personas", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/personas"] });
      setIsPersonaOpen(false);
      toast({ title: "Persona created" });
    },
  });

  const handleTopicCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    topicMutation.mutate({
      name: formData.get("name") as string,
      topicKey: formData.get("topicKey") as string,
      description: formData.get("description") as string,
    });
  };

  const handleSkillCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    skillMutation.mutate({
      name: formData.get("name") as string,
      skillKey: formData.get("skillKey") as string,
      description: formData.get("description") as string,
    });
  };

  const handlePersonaCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    personaMutation.mutate({
      name: formData.get("name") as string,
      personaKey: formData.get("personaKey") as string,
      description: formData.get("description") as string,
    });
  };

  const isLoading = topicsLoading || skillsLoading || personasLoading;

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="cms-taxonomy">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Taxonomy</h1>
        <p className="text-muted-foreground">Manage topics, skills, and role personas</p>
      </div>

      <Tabs defaultValue="topics">
        <TabsList>
          <TabsTrigger value="topics" data-testid="tab-topics">
            <Tags className="h-4 w-4 mr-2" />
            Topics
          </TabsTrigger>
          <TabsTrigger value="skills" data-testid="tab-skills">
            <Target className="h-4 w-4 mr-2" />
            Skills
          </TabsTrigger>
          <TabsTrigger value="personas" data-testid="tab-personas">
            <Users className="h-4 w-4 mr-2" />
            Role Personas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="topics" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Categorize content by topics</p>
            <Dialog open={isTopicOpen} onOpenChange={setIsTopicOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-topic">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Topic
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Topic</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleTopicCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" name="name" required placeholder="e.g., Programming" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="topicKey">Topic Key</Label>
                    <Input id="topicKey" name="topicKey" required placeholder="e.g., programming" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" placeholder="Optional description..." />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsTopicOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={topicMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {topics?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No topics yet</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {topics?.map((topic) => (
                    <Badge key={topic.topicId} variant="secondary" className="py-1.5 px-3">
                      {topic.name}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="skills" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Define skills learners can acquire</p>
            <Dialog open={isSkillOpen} onOpenChange={setIsSkillOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-skill">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Skill
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Skill</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSkillCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" name="name" required placeholder="e.g., Python Programming" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="skillKey">Skill Key</Label>
                    <Input id="skillKey" name="skillKey" required placeholder="e.g., python-programming" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" placeholder="Optional description..." />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsSkillOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={skillMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {skills?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No skills yet</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skills?.map((skill) => (
                    <Badge key={skill.skillId} variant="outline" className="py-1.5 px-3">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="personas" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Define target learner personas</p>
            <Dialog open={isPersonaOpen} onOpenChange={setIsPersonaOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-persona">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Persona
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Role Persona</DialogTitle>
                </DialogHeader>
                <form onSubmit={handlePersonaCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" name="name" required placeholder="e.g., Software Developer" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="personaKey">Persona Key</Label>
                    <Input id="personaKey" name="personaKey" required placeholder="e.g., software-developer" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" placeholder="Describe this persona..." />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsPersonaOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={personaMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {personas?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No personas yet</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {personas?.map((persona) => (
                    <Card key={persona.personaId} className="hover-elevate">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">{persona.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{persona.description || "No description"}</p>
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
