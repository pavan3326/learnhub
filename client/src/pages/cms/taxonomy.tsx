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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Plus, Tags, Target, Users, FolderTree, X } from "lucide-react";
import type { CMSTopic, CMSSkill, CMSRolePersona, CMSSkillCategory } from "@shared/schema";

export default function CMSTaxonomy() {
  const [isTopicOpen, setIsTopicOpen] = useState(false);
  const [isSkillOpen, setIsSkillOpen] = useState(false);
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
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

  const { data: skillCategories, isLoading: categoriesLoading } = useQuery<CMSSkillCategory[]>({
    queryKey: ["/api/cms/skill-categories"],
  });

  const topicMutation = useMutation({
    mutationFn: async (data: { name: string; topicKey: string; description?: string }) => {
      return await apiRequest("POST", "/api/cms/topics", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/topics"] });
      setIsTopicOpen(false);
      toast({ title: "Topic created" });
    },
  });

  const skillMutation = useMutation({
    mutationFn: async (data: { name: string; skillKey: string; description?: string; categoryId?: string }) => {
      return await apiRequest("POST", "/api/cms/skills", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/skills"] });
      setIsSkillOpen(false);
      toast({ title: "Skill created" });
    },
  });

  const personaMutation = useMutation({
    mutationFn: async (data: { name: string; personaKey: string; description?: string }) => {
      return await apiRequest("POST", "/api/cms/personas", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/personas"] });
      setIsPersonaOpen(false);
      toast({ title: "Persona created" });
    },
  });

  const categoryMutation = useMutation({
    mutationFn: async (data: { name: string; categoryKey: string }) => {
      return await apiRequest("POST", "/api/cms/skill-categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/skill-categories"] });
      setIsCategoryOpen(false);
      toast({ title: "Skill category created" });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/cms/topics/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/cms/topics"] }); toast({ title: "Topic deleted" }); },
    onError: (error: Error) => { toast({ title: "Error deleting topic", description: error.message, variant: "destructive" }); },
  });

  const deleteSkillMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/cms/skills/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/cms/skills"] }); toast({ title: "Skill deleted" }); },
    onError: (error: Error) => { toast({ title: "Error deleting skill", description: error.message, variant: "destructive" }); },
  });

  const deletePersonaMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/cms/personas/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/cms/personas"] }); toast({ title: "Persona deleted" }); },
    onError: (error: Error) => { toast({ title: "Error deleting persona", description: error.message, variant: "destructive" }); },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/cms/skill-categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/skill-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/skills"] });
      toast({ title: "Skill category deleted" });
    },
    onError: (error: Error) => { toast({ title: "Error deleting category", description: error.message, variant: "destructive" }); },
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
      categoryId: (formData.get("categoryId") as string) || undefined,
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

  const handleCategoryCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    categoryMutation.mutate({
      name: formData.get("name") as string,
      categoryKey: formData.get("categoryKey") as string,
    });
  };

  const isLoading = topicsLoading || skillsLoading || personasLoading || categoriesLoading;

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-taxonomy">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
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
          <TabsTrigger value="categories" data-testid="tab-categories">
            <FolderTree className="h-4 w-4 mr-2" />
            Skill Categories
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
                    <AlertDialog key={topic.topicId}>
                      <Badge variant="secondary" className="py-1.5 px-3 gap-1">
                        {topic.name}
                        <AlertDialogTrigger asChild>
                          <button className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                            <X className="h-3 w-3" />
                          </button>
                        </AlertDialogTrigger>
                      </Badge>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Topic</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{topic.name}"? It will be unlinked from all products and units that reference it.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteTopicMutation.mutate(topic.topicId)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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
                    <Label htmlFor="categoryId">Category (optional)</Label>
                    <select name="categoryId" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                      <option value="">No category</option>
                      {skillCategories?.map((cat) => (
                        <option key={cat.categoryId} value={cat.categoryId}>{cat.name}</option>
                      ))}
                    </select>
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
                    <AlertDialog key={skill.skillId}>
                      <Badge variant="outline" className="py-1.5 px-3 gap-1">
                        {skill.name}
                        <AlertDialogTrigger asChild>
                          <button className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                            <X className="h-3 w-3" />
                          </button>
                        </AlertDialogTrigger>
                      </Badge>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Skill</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{skill.name}"? It will be unlinked from all units that reference it.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteSkillMutation.mutate(skill.skillId)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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
                      <CardHeader className="pb-2 flex flex-row items-start justify-between">
                        <CardTitle className="text-base">{persona.name}</CardTitle>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                              <X className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Persona</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{persona.name}"? It will be unlinked from all products that reference it.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletePersonaMutation.mutate(persona.personaId)}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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

        <TabsContent value="categories" className="space-y-4 mt-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Organize skills into categories</p>
            <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-category">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Skill Category</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCategoryCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" name="name" required placeholder="e.g., Technical Skills" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="categoryKey">Category Key</Label>
                    <Input id="categoryKey" name="categoryKey" required placeholder="e.g., technical-skills" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsCategoryOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={categoryMutation.isPending}>Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <Card>
            <CardContent className="p-4">
              {skillCategories?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No skill categories yet</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {skillCategories?.map((cat) => (
                    <Card key={cat.categoryId} className="hover-elevate">
                      <CardHeader className="pb-2 flex flex-row items-start justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                          <FolderTree className="h-4 w-4" />
                          {cat.name}
                        </CardTitle>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                              <X className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Skill Category</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{cat.name}"? Skills in this category will remain but become uncategorized.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteCategoryMutation.mutate(cat.categoryId)}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-muted-foreground">{cat.categoryKey}</p>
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
    </div>
  );
}
