"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useModal, useIsModalOpen, useModalProps } from "@/stores/modal.store";
import { useCreateUser, useUpdateUser, User } from "@/features/users";
import { Loader2, UserCog, ShieldCheck, GraduationCap, Calculator } from "lucide-react";

export const userFormSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  mobileNumber: z.coerce
    .number({ invalid_type_error: "Enter a valid mobile number" })
    .min(1000000000, "Mobile number must be at least 10 digits")
    .max(999999999999, "Mobile number is too long"),
  password: z.string().optional(),
  role: z.enum(["admin", "teacher", "accountant"]),
  isActive: z.boolean(),
});

export type UserFormData = z.infer<typeof userFormSchema>;

const EMPTY_VALUES: UserFormData = {
  name: "",
  mobileNumber: 0,
  password: "",
  role: "teacher",
  isActive: true,
};

export function UserFormModal() {
  const { closeModal } = useModal();
  const isOpen = useIsModalOpen("user.upsert");
  const props = useModalProps("user.upsert");
  const userToEdit = props?.user as User | undefined;
  const isEditing = !!userToEdit;

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const isPending = createUser.isPending || updateUser.isPending;

  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (userToEdit) {
      form.reset({
        name: userToEdit.name,
        mobileNumber: userToEdit.mobileNumber,
        role: userToEdit.role,
        isActive: userToEdit.isActive,
        password: "",
      });
    } else {
      form.reset(EMPTY_VALUES);
    }
  }, [isOpen, userToEdit, form]);

  const onSubmit = (data: UserFormData) => {
    if (isEditing) {
      const updateData: Partial<UserFormData> = { ...data };
      if (!updateData.password) delete updateData.password;
      updateUser.mutate(
        { id: userToEdit._id, input: updateData },
        { onSuccess: () => closeModal("user.upsert") }
      );
    } else {
      if (!data.password || data.password.length < 6) {
        form.setError("password", {
          message: "Password must be at least 6 characters long",
        });
        return;
      }
      createUser.mutate(data, { onSuccess: () => closeModal("user.upsert") });
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeModal("user.upsert");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-md w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <UserCog className="w-3.5 h-3.5" />
            Staff Administration
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            {isEditing ? "Edit Staff Member" : "Create Staff Account"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isEditing
              ? "Update staff credentials, assign roles, and configure system access permissions."
              : "Register a new staff member and assign their institutional system role."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col flex-1 min-h-0 overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Full Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. John Doe"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mobileNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Mobile Number (Login ID)
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="e.g. 9810010001"
                        className="bg-surface h-10 font-mono border-border-subtle focus-visible:ring-primary"
                        value={field.value === 0 ? "" : field.value}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? 0 : Number(e.target.value)
                          )
                        }
                      />
                    </FormControl>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Used as the primary phone number and login ID.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      System Role
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-surface h-10 border-border-subtle focus:ring-primary">
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="teacher">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                            <span>Teacher</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="admin">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
                            <span>Administrator</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="accountant">
                          <div className="flex items-center gap-2">
                            <Calculator className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Accountant</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Controls access permissions and visible navigation tabs.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      {isEditing
                        ? "Reset Password (optional)"
                        : "Account Password"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={
                          isEditing
                            ? "Leave blank to keep current password"
                            : "Enter a secure password"
                        }
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-xl border border-border-subtle bg-surface p-3 shadow-2xs">
                    <div className="space-y-0.5">
                      <FormLabel className="text-xs font-semibold text-foreground">
                        Account Active
                      </FormLabel>
                      <FormDescription className="text-[11px] text-muted-foreground">
                        Inactive accounts are blocked from logging into the portal.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("user.upsert")}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending}
                className="min-w-[120px]"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Save Changes"
                ) : (
                  "Create Account"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
