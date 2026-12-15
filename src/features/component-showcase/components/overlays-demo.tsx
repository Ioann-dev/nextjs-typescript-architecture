"use client";

import { useState } from "react";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";

export function OverlaysDemo() {
  const [lastAction, setLastAction] = useState("None yet");
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Open dialog</Button>
          </DialogTrigger>
          <DialogContent
            title="Archive this item?"
            description="This is a demonstration. Focus is trapped here until you close the dialog."
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button onClick={() => setConfirmed(true)}>Confirm</Button>
                </DialogClose>
              </>
            }
          >
            <p className="text-sm">
              Press Escape, choose Cancel or confirm to return focus to the trigger.
            </p>
          </DialogContent>
        </Dialog>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary">Actions</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Item actions</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => setLastAction("Rename")}>
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setLastAction("Duplicate")}>
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setLastAction("Delete")}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <p className="text-muted text-sm" role="status">
          Last menu action: <strong className="text-foreground">{lastAction}</strong>
          {confirmed ? " · Dialog confirmed" : ""}
        </p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList aria-label="Component documentation">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="a11y">Accessibility</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="text-sm">
          Tabs expose one panel at a time. Use the arrow keys to move between triggers.
        </TabsContent>
        <TabsContent value="usage" className="text-sm">
          Compose <code>Tabs</code>, <code>TabsList</code>, <code>TabsTrigger</code> and{" "}
          <code>TabsContent</code>.
        </TabsContent>
        <TabsContent value="a11y" className="text-sm">
          Roles, <code>aria-selected</code> and roving tabindex come from Radix.
        </TabsContent>
      </Tabs>
    </div>
  );
}
