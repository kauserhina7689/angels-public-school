"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Phone,
  Lock,
  Users,
  User,
  Eye,
  EyeOff,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { loginFormSchema, LoginFormValues, useLogin } from "@/features/auth";

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      mobileNumber: 1234567890,
      password: "Password@123",
      userType: "school",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    login.mutate(data, {
      onError: (error) => {
        error.errors?.forEach((err) =>
          setError(err.field as keyof LoginFormValues, { message: err.message })
        );
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background p-4 sm:p-8">
      <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-8 max-w-5xl mx-auto w-full my-auto">
        {/* Branding Section */}
        <div className="text-center md:text-left md:w-1/2">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-card rounded-2xl mb-4 shadow-md border border-border-subtle p-2">
            <Image
              src="/logo.png"
              alt="Angels Public School"
              width={72}
              height={72}
              className="object-contain"
              priority
            />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight mb-1.5">
            Angels Public School
          </h1>
          <p className="text-primary font-semibold text-xs tracking-wide uppercase mb-2">
            Light of Knowledge • Jalalabad
          </p>
          <p className="text-muted-foreground text-sm max-w-sm">
            Institutional management portal for administrators, teachers, and academic records.
          </p>
        </div>

        {/* Login Card */}
        <Card className="w-full md:w-1/2 max-w-md shadow-lg border-border-subtle">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold text-center text-foreground">
              Welcome back
            </CardTitle>
            <CardDescription className="text-center text-xs text-muted-foreground">
              Sign in to your account portal
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* User Type */}
              <div className="space-y-1.5">
                <Label htmlFor="userType" className="text-xs font-medium text-foreground">
                  I am logging in as
                </Label>
                <Select
                  onValueChange={(value) =>
                    setValue("userType", value as "school" | "student")
                  }
                  defaultValue="school"
                >
                  <SelectTrigger className="w-full h-11">
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="school" className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-primary-subtle rounded-md flex items-center justify-center border border-primary/20">
                          <Users className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium text-xs text-foreground">School Administrator</div>
                          <div className="text-[10px] text-muted-foreground">
                            Manage institution data & classes
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="student" className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-info-subtle rounded-md flex items-center justify-center border border-info-border">
                          <User className="w-4 h-4 text-info-subtle-foreground" />
                        </div>
                        <div>
                          <div className="font-medium text-xs text-foreground">Student</div>
                          <div className="text-[10px] text-muted-foreground">
                            View grades, attendance & homework
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {errors.userType && (
                  <p className="text-destructive text-xs font-medium">
                    {errors.userType.message}
                  </p>
                )}
              </div>

              {/* Mobile Number */}
              <div className="space-y-1.5">
                <Label htmlFor="mobileNumber" className="text-xs font-medium text-foreground">
                  Mobile Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="mobileNumber"
                    type="number"
                    placeholder="Enter 10-digit number"
                    {...register("mobileNumber", { valueAsNumber: true })}
                    className="pl-9"
                  />
                </div>
                {errors.mobileNumber && (
                  <p className="text-destructive text-xs font-medium">
                    {errors.mobileNumber.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium text-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    {...register("password")}
                    className="pl-9 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-destructive text-xs font-medium">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={login.isPending}
                className="w-full mt-2"
              >
                {login.isPending ? "Signing in..." : "Sign in to Account"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="text-center text-xs text-muted-foreground py-4 border-t border-border-subtle">
        <p>© Angels Public School, Jalalabad. All rights reserved.</p>
      </div>
    </div>
  );
}
