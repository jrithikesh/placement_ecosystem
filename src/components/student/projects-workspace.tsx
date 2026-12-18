"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ExternalLink,
  FolderGit2,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { ProjectRow } from "@/types/database";
import {
  projectSchema,
  projectStatusValues,
  type ProjectInput,
} from "@/lib/validators/project";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/forms/field-error";
import { ModuleHeader } from "@/components/layout/module-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDeleteDialog } from "@/components/layout/confirm-delete-dialog";

interface ProjectsWorkspaceProps {
  initialProjects: ProjectRow[];
}

export function ProjectsWorkspace({ initialProjects }: ProjectsWorkspaceProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectRow[]>(initialProjects);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRow | null>(null);
  const [techStackInput, setTechStackInput] = useState("");
  const [deletingProject, setDeletingProject] = useState<ProjectRow | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: "",
      description: "",
      tech_stack: [],
      status: "In Progress",
      repo_url: "",
      live_url: "",
    },
  });

  const summary = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter((p) => p.status === "Completed").length;
    const inProgress = total - completed;
    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, completionRate };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (statusFilter === "ALL") return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  function openAddDialog() {
    setEditingProject(null);
    setTechStackInput("");
    form.reset({
      title: "",
      description: "",
      tech_stack: [],
      status: "In Progress",
      repo_url: "",
      live_url: "",
    });
    setDialogOpen(true);
  }

  function openEditDialog(project: ProjectRow) {
    setEditingProject(project);
    setTechStackInput((project.tech_stack ?? []).join(", "));
    form.reset({
      title: project.title,
      description: project.description ?? "",
      tech_stack: project.tech_stack ?? [],
      status: project.status,
      repo_url: project.repo_url ?? "",
      live_url: project.live_url ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: ProjectInput) {
    const parsedStack = techStackInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: ProjectInput = {
      ...values,
      tech_stack: parsedStack.length > 0 ? parsedStack : null,
    };

    try {
      if (editingProject) {
        const updated = await apiRequest<ProjectRow>(
          `/api/projects/${editingProject.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
        setProjects((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        toast.success("Project updated");
      } else {
        const created = await apiRequest<ProjectRow>("/api/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setProjects((prev) => [created, ...prev]);
        toast.success("Project added");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save project"
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deletingProject) return;
    setIsDeleting(true);
    try {
      await apiRequest<{ id: string }>(`/api/projects/${deletingProject.id}`, {
        method: "DELETE",
      });
      setProjects((prev) =>
        prev.filter((item) => item.id !== deletingProject.id)
      );
      toast.success("Project deleted");
      setDeletingProject(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete project"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Engineering Portfolio"
        title="Projects"
        description="Showcase production systems, capstone builds, technical stacks, repository links, and live deployments."
        action={
          <Button
            type="button"
            onClick={openAddDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </Button>
        }
      />

      {/* Completion Summary */}
      <section
        aria-label="Project completion summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Total Projects
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.total}
          </p>
        </div>
        <div className="rounded-md border border-[#B7C7AE] bg-[#B7C7AE]/20 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            Completed
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {summary.completed}
          </p>
        </div>
        <div className="rounded-md border border-[#C58A55]/60 bg-[#C58A55]/15 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#202923]">
            In Progress
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#202923]">
            {summary.inProgress}
          </p>
        </div>
        <div className="rounded-md border border-border bg-card p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Completion Rate
          </p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {summary.completionRate}%
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["ALL", ...projectStatusValues].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === status
                  ? "border-[#202923] bg-[#202923] text-[#F5F2EA]"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              }`}
            >
              {status === "ALL" ? "All Projects" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Project List */}
      {projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects added yet"
          description="Document your software engineering projects with their tech stack, GitHub repository, and live deployment links."
          action={
            <Button
              type="button"
              onClick={openAddDialog}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              <Plus className="h-4 w-4" />
              Add First Project
            </Button>
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={`No ${statusFilter.toLowerCase()} projects`}
          description="Switch the status filter or add a new project."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusFilter("ALL")}
            >
              Show All Projects
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-6"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-foreground">
                    {project.title}
                  </h2>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium ${
                      project.status === "Completed"
                        ? "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]"
                        : "border-[#C58A55]/60 bg-[#C58A55]/15 text-[#202923]"
                    }`}
                  >
                    {project.status}
                  </span>
                </div>

                {project.description ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                ) : (
                  <p className="text-xs italic text-muted-foreground">
                    No project description provided.
                  </p>
                )}

                {project.tech_stack && project.tech_stack.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.tech_stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {(project.repo_url || project.live_url) && (
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                    {project.repo_url && (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                      >
                        Repository
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {project.live_url && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Live Deployment
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEditDialog(project)}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeletingProject(project)}
                  className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Project Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingProject ? "Edit Project" : "Add Project"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Add your engineering project details, tech stack, and links.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="project-title">Project Title</Label>
              <Input
                id="project-title"
                type="text"
                placeholder="CampusQueue — Placement Drive Scheduler"
                {...form.register("title")}
              />
              <FieldError message={form.formState.errors.title?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-status">Status</Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="project-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {projectStatusValues.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={form.formState.errors.status?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-tech-stack">
                Tech Stack (comma-separated)
              </Label>
              <Input
                id="project-tech-stack"
                type="text"
                value={techStackInput}
                onChange={(e) => setTechStackInput(e.target.value)}
                placeholder="Next.js, TypeScript, PostgreSQL, Tailwind CSS"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="project-description">Description</Label>
              <Textarea
                id="project-description"
                rows={3}
                placeholder="Architecture, problem solved, and measurable outcomes."
                {...form.register("description")}
              />
              <FieldError
                message={form.formState.errors.description?.message}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="project-repo">Repository URL</Label>
                <Input
                  id="project-repo"
                  type="url"
                  placeholder="https://github.com/..."
                  {...form.register("repo_url")}
                />
                <FieldError message={form.formState.errors.repo_url?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-live">Live Deployment URL</Label>
                <Input
                  id="project-live"
                  type="url"
                  placeholder="https://app.example.com"
                  {...form.register("live_url")}
                />
                <FieldError message={form.formState.errors.live_url?.message} />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingProject ? (
                  "Save Changes"
                ) : (
                  "Add Project"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingProject)}
        onOpenChange={(open) => {
          if (!open) setDeletingProject(null);
        }}
        title="Delete Project"
        itemName={deletingProject?.title}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
