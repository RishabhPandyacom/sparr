"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { createActions } from "@/lib/nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Topbar "New" button: the same create actions the ⌘K palette offers. */
export function NewMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 items-center gap-1.5 rounded-full bg-fg px-3.5 text-sm font-medium text-white shadow-soft outline-none transition-colors hover:bg-black focus-visible:ring-4 focus-visible:ring-brand/25">
        <Plus className="size-4" aria-hidden />
        <span className="hidden sm:inline">New</span>
        <span className="sr-only sm:hidden">Create new</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-[11.5px] font-medium text-fg-3">Create</DropdownMenuLabel>
          {createActions.map((a) => (
            <DropdownMenuItem key={a.href} render={<Link href={a.href} />} className="gap-2.5 py-2">
              <a.icon className="size-4 text-fg-3" aria-hidden />
              {a.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
