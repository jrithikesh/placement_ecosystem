"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Award,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { ProfileRow, StudentSkillRow } from "@/types/database";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/validators/profile";
import {
  SKILL_CATEGORIES,
  skillProficiencyValues,
  studentSkillSchema,
  type StudentSkillInput,
} from "@/lib/validators/student-skill";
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

interface ProfileWorkspaceProps {
  initialProfile: ProfileRow;
  initialSkills: StudentSkillRow[];
}

function proficiencyBadgeClass(proficiency: StudentSkillRow["proficiency"]) {
  switch (proficiency) {
    case "Advanced":
      return "border-[#B7C7AE] bg-[#B7C7AE]/35 text-[#202923]";
    case "Intermediate":
      return "border-[#A9B7C7] bg-[#A9B7C7]/30 text-[#202923]";
    case "Beginner":
      return "border-[#C58A55]/50 bg-[#C58A55]/15 text-[#202923]";
  }
}

export function ProfileWorkspace({
  initialProfile,
  initialSkills,
}: ProfileWorkspaceProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileRow>(initialProfile);
  const [skills, setSkills] = useState<StudentSkillRow[]>(initialSkills);
  const [companiesInput, setCompaniesInput] = useState<string>(
    (initialProfile.target_companies ?? []).join(", ")
  );

  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<StudentSkillRow | null>(
    null
  );
  const [deletingSkill, setDeletingSkill] = useState<StudentSkillRow | null>(
    null
  );
  const [isDeletingSkill, setIsDeletingSkill] = useState(false);

  const profileForm = useForm({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      full_name: initialProfile.full_name,
      department: initialProfile.department ?? "",
      graduation_year: initialProfile.graduation_year ?? undefined,
      cgpa:
        initialProfile.cgpa !== null && initialProfile.cgpa !== undefined
          ? Number(initialProfile.cgpa)
          : undefined,
      target_role: initialProfile.target_role ?? "",
      target_companies: initialProfile.target_companies ?? [],
      github_url: initialProfile.github_url ?? "",
      linkedin_url: initialProfile.linkedin_url ?? "",
      leetcode_url: initialProfile.leetcode_url ?? "",
      resume_url: initialProfile.resume_url ?? "",
    },
  });

  const skillForm = useForm({
    resolver: zodResolver(studentSkillSchema),
    defaultValues: {
      skill_name: "",
      category: "Language",
      proficiency: "Intermediate",
      evidence_note: "",
    },
  });

  async function onSaveProfile(values: ProfileUpdateInput) {
    const parsedCompanies = companiesInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      const updated = await apiRequest<ProfileRow>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({
          ...values,
          target_companies: parsedCompanies.length > 0 ? parsedCompanies : null,
        }),
      });
      setProfile(updated);
      setCompaniesInput((updated.target_companies ?? []).join(", "));
      toast.success("Profile updated");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    }
  }

  function openAddSkillDialog() {
    setEditingSkill(null);
    skillForm.reset({
      skill_name: "",
      category: "Language",
      proficiency: "Intermediate",
      evidence_note: "",
    });
    setSkillDialogOpen(true);
  }

  function openEditSkillDialog(skill: StudentSkillRow) {
    setEditingSkill(skill);
    skillForm.reset({
      skill_name: skill.skill_name,
      category: skill.category ?? "Language",
      proficiency: skill.proficiency,
      evidence_note: skill.evidence_note ?? "",
    });
    setSkillDialogOpen(true);
  }

  async function onSubmitSkill(values: StudentSkillInput) {
    try {
      if (editingSkill) {
        const updated = await apiRequest<StudentSkillRow>(
          `/api/skills/${editingSkill.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(values),
          }
        );
        setSkills((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        toast.success("Skill updated");
      } else {
        const created = await apiRequest<StudentSkillRow>("/api/skills", {
          method: "POST",
          body: JSON.stringify(values),
        });
        setSkills((prev) => [created, ...prev]);
        toast.success("Skill added");
      }
      setSkillDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save skill");
    }
  }

  async function handleConfirmDeleteSkill() {
    if (!deletingSkill) {
      return;
    }
    setIsDeletingSkill(true);
    try {
      await apiRequest<{ id: string }>(`/api/skills/${deletingSkill.id}`, {
        method: "DELETE",
      });
      setSkills((prev) => prev.filter((item) => item.id !== deletingSkill.id));
      toast.success("Skill deleted");
      setDeletingSkill(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete skill"
      );
    } finally {
      setIsDeletingSkill(false);
    }
  }

  const categoryOptions = Array.from(
    new Set([
      ...SKILL_CATEGORIES,
      ...(editingSkill?.category ? [editingSkill.category] : []),
    ])
  );

  return (
    <div className="space-y-8">
      <ModuleHeader
        eyebrow="Identity & Competencies"
        title="My Profile & Technical Skills"
        description="Maintain your academic credentials, target placement roles, portfolio links, and verified technical competencies."
      />

      {/* Profile Details Card */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="mb-6 flex flex-col gap-1 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Academic &amp; Placement Profile
            </h2>
            <p className="text-xs text-muted-foreground">
              Email is bound to your authenticated account and remains read-only.
            </p>
          </div>
          {profile.resume_url && (
            <a
              href={profile.resume_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
            >
              View Resume
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          className="space-y-5"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-full-name">Full Name</Label>
              <Input
                id="profile-full-name"
                type="text"
                {...profileForm.register("full_name")}
              />
              <FieldError
                message={profileForm.formState.errors.full_name?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email (Read-only)</Label>
              <Input
                id="profile-email"
                type="email"
                value={profile.email}
                readOnly
                disabled
                className="bg-muted/70 text-muted-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-department">Department</Label>
              <Input
                id="profile-department"
                type="text"
                placeholder="Computer Science & Engineering"
                {...profileForm.register("department")}
              />
              <FieldError
                message={profileForm.formState.errors.department?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-grad-year">Graduation Year</Label>
                <Input
                  id="profile-grad-year"
                  type="number"
                  min={2000}
                  max={2040}
                  {...profileForm.register("graduation_year", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={profileForm.formState.errors.graduation_year?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-cgpa">CGPA (0–10)</Label>
                <Input
                  id="profile-cgpa"
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  {...profileForm.register("cgpa", {
                    setValueAs: (v) =>
                      v === "" || v === null ? null : Number(v),
                  })}
                />
                <FieldError
                  message={profileForm.formState.errors.cgpa?.message}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-target-role">Target Role</Label>
              <Input
                id="profile-target-role"
                type="text"
                placeholder="Software Development Engineer"
                {...profileForm.register("target_role")}
              />
              <FieldError
                message={profileForm.formState.errors.target_role?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-target-companies">
                Target Companies (comma-separated)
              </Label>
              <Input
                id="profile-target-companies"
                type="text"
                value={companiesInput}
                onChange={(e) => setCompaniesInput(e.target.value)}
                placeholder="Atlassian, Razorpay, Microsoft"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-github">GitHub URL</Label>
              <Input
                id="profile-github"
                type="url"
                placeholder="https://github.com/username"
                {...profileForm.register("github_url")}
              />
              <FieldError
                message={profileForm.formState.errors.github_url?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-linkedin">LinkedIn URL</Label>
              <Input
                id="profile-linkedin"
                type="url"
                placeholder="https://linkedin.com/in/username"
                {...profileForm.register("linkedin_url")}
              />
              <FieldError
                message={profileForm.formState.errors.linkedin_url?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-leetcode">LeetCode URL</Label>
              <Input
                id="profile-leetcode"
                type="url"
                placeholder="https://leetcode.com/u/username"
                {...profileForm.register("leetcode_url")}
              />
              <FieldError
                message={profileForm.formState.errors.leetcode_url?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-resume">Resume URL</Label>
              <Input
                id="profile-resume"
                type="url"
                placeholder="https://drive.google.com/..."
                {...profileForm.register("resume_url")}
              />
              <FieldError
                message={profileForm.formState.errors.resume_url?.message}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="submit"
              disabled={profileForm.formState.isSubmitting}
              className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
            >
              {profileForm.formState.isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Profile...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Profile
                </>
              )}
            </Button>
          </div>
        </form>
      </section>

      {/* Skills Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Technical Skills Inventory
            </h2>
            <p className="text-xs text-muted-foreground">
              Document core languages, frameworks, CS fundamentals, and tools
              with supporting evidence.
            </p>
          </div>
          <Button
            type="button"
            onClick={openAddSkillDialog}
            className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
          >
            <Plus className="h-4 w-4" />
            Add Skill
          </Button>
        </div>

        {skills.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No skills recorded yet"
            description="Add your programming languages, frameworks, core computer science topics, and engineering tools to track proficiency."
            action={
              <Button
                type="button"
                onClick={openAddSkillDialog}
                className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                <Plus className="h-4 w-4" />
                Add Your First Skill
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {skills.map((skill) => (
              <article
                key={skill.id}
                className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        {skill.skill_name}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {skill.category ?? "Uncategorized"}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium ${proficiencyBadgeClass(
                        skill.proficiency
                      )}`}
                    >
                      {skill.proficiency}
                    </span>
                  </div>
                  {skill.evidence_note ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {skill.evidence_note}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs italic text-muted-foreground">
                      No evidence note added.
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditSkillDialog(skill)}
                    className="gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingSkill(skill)}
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
      </section>

      {/* Add / Edit Skill Dialog */}
      <Dialog open={skillDialogOpen} onOpenChange={setSkillDialogOpen}>
        <DialogContent className="border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingSkill ? "Edit Technical Skill" : "Add Technical Skill"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Record a skill, its category, proficiency level, and concrete
              evidence.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={skillForm.handleSubmit(onSubmitSkill)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="skill-name">Skill Name</Label>
              <Input
                id="skill-name"
                type="text"
                placeholder="TypeScript"
                {...skillForm.register("skill_name")}
              />
              <FieldError
                message={skillForm.formState.errors.skill_name?.message}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="skill-category">Category</Label>
                <Controller
                  control={skillForm.control}
                  name="category"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "Language"}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger id="skill-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError
                  message={skillForm.formState.errors.category?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="skill-proficiency">Proficiency</Label>
                <Controller
                  control={skillForm.control}
                  name="proficiency"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="skill-proficiency">
                        <SelectValue placeholder="Select proficiency" />
                      </SelectTrigger>
                      <SelectContent>
                        {skillProficiencyValues.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError
                  message={skillForm.formState.errors.proficiency?.message}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skill-evidence">Evidence Note</Label>
              <Textarea
                id="skill-evidence"
                rows={3}
                placeholder="Describe projects, coursework, or problem counts demonstrating this skill."
                {...skillForm.register("evidence_note")}
              />
              <FieldError
                message={skillForm.formState.errors.evidence_note?.message}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSkillDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={skillForm.formState.isSubmitting}
                className="gap-2 bg-[#202923] text-[#F5F2EA] hover:bg-[#202923]/90"
              >
                {skillForm.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingSkill ? (
                  "Save Changes"
                ) : (
                  "Add Skill"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deletingSkill)}
        onOpenChange={(open) => {
          if (!open) setDeletingSkill(null);
        }}
        title="Delete Technical Skill"
        itemName={deletingSkill?.skill_name}
        isDeleting={isDeletingSkill}
        onConfirm={handleConfirmDeleteSkill}
      />
    </div>
  );
}
