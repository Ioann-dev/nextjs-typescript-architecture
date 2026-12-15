"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { Alert, Button, Checkbox, Input, Select, Textarea } from "@/components/ui";
import {
  validateShowcaseForm,
  type ShowcaseFormErrors,
} from "@/features/component-showcase/lib/validate-form";

type Status = "idle" | "submitting" | "success";

export function FormDemo() {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [errors, setErrors] = useState<ShowcaseFormErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const result = validateShowcaseForm({
      name: data.get("name"),
      email: data.get("email"),
      topic: data.get("topic"),
      message: data.get("message"),
      accept: data.get("accept") === "on",
    });

    if (!result.success) {
      setErrors(result.errors);
      setStatus("idle");
      // Move focus to the first invalid control so keyboard and screen-reader users land on it.
      const target = form.elements.namedItem(result.firstInvalid);
      if (target instanceof HTMLElement) target.focus();
      return;
    }

    setErrors({});
    setStatus("submitting");
    timer.current = setTimeout(() => {
      setStatus("success");
      form.reset();
    }, 1000);
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid max-w-xl gap-5"
      aria-label="Example form"
    >
      {errorCount > 0 ? (
        <Alert
          variant="danger"
          title={`Fix ${errorCount} ${errorCount === 1 ? "field" : "fields"} to continue`}
        />
      ) : null}
      {status === "success" ? (
        <Alert
          variant="success"
          title="Form is valid. Nothing was sent; this is a demo."
        />
      ) : null}

      <Input name="name" label="Name" required autoComplete="name" error={errors.name} />
      <Input
        name="email"
        type="email"
        label="Email"
        required
        autoComplete="email"
        hint="Use a placeholder address such as name@example.test."
        error={errors.email}
      />
      <Select name="topic" label="Topic" required defaultValue="" error={errors.topic}>
        <option value="" disabled>
          Select a topic
        </option>
        <option value="feedback">Feedback</option>
        <option value="question">Question</option>
        <option value="bug">Bug report</option>
      </Select>
      <Textarea
        name="message"
        label="Message"
        required
        hint="10 to 280 characters."
        error={errors.message}
      />
      <Checkbox name="accept" label="I understand this is a demo" error={errors.accept} />

      <div>
        <Button type="submit" loading={status === "submitting"}>
          Submit
        </Button>
      </div>
    </form>
  );
}
