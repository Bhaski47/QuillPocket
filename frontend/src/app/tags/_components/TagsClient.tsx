"use client";

import { useGeneral } from "@/provider/GeneralProvider";
import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";
import { SearchField } from "@/components/FilterControls";
import { Tag, User } from "@/types";
import { useTodoStore } from "@/store/useTodoStore";
import { useUserStore } from "@/store/useUserStore";
import { onCreateTag } from "@/actions/onCreateTag";
import { onDeleteTag } from "@/actions/onDeleteTag";
import { toast } from "@/utils/toast";
import { normalizeTag, tagColor } from "@/utils/tags";
import { LuArrowUpDown, LuCheck, LuChevronDown, LuHash, LuPencil, LuPlus, LuSearch, LuTrash2 } from "react-icons/lu";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import { IoPricetagsOutline } from "react-icons/io5";
import "./tags.css";

const sortOptions = [
  { key: "name", label: "Name A–Z" },
  { key: "count", label: "Most tasks" },
  { key: "notes", label: "Most notes" },
];

export default function TagsClient({
  initialTags,
  userDetails,
}: {
  initialTags: Tag[];
  userDetails?: User | null;
}) {
  const tags = useTodoStore((s) => s.tags);
  const setTags = useTodoStore((s) => s.setTags);
  const addTag = useTodoStore((s) => s.addTag);
  const removeTag = useTodoStore((s) => s.removeTag);

  const setEmail = useUserStore((s) => s.setEmail);
  const setUserName = useUserStore((s) => s.setUserName);

  const { prefs } = useGeneral();
  const [editing, setEditing] = useState<Tag | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const [newTagName, setNewTagName] = useState("");
  const [order, setOrder] = useState("name");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [tagToDelete, setTagToDelete] = useState<Tag | null>(null);

  const { isOpen, onOpen, onClose } = useDisclosure();

  // Sync user details so sidebar NameBox always displays userName on page refresh
  useEffect(() => {
    if (userDetails && "username" in userDetails && userDetails.username) {
      setUserName(userDetails.username);
    }
    if (userDetails && "email" in userDetails && userDetails.email) {
      setEmail(userDetails.email);
    }
  }, [userDetails, setUserName, setEmail]);

  // Sync initialTags into store on mount or when initialTags change
  useEffect(() => {
    if (Array.isArray(initialTags)) {
      setTags(initialTags);
    }
  }, [initialTags, setTags]);

  const filteredTags = useMemo(() => {
    const q = normalizeTag(searchQuery);
    return tags.filter(t => t.name.toLowerCase().includes(q)).sort((a, b) => {
      if (order === "count" && a.todoCount !== b.todoCount) return b.todoCount - a.todoCount;
      if (order === "notes" && (a.noteCount ?? 0) !== (b.noteCount ?? 0)) return (b.noteCount ?? 0) - (a.noteCount ?? 0);
      return a.name.localeCompare(b.name);
    });
  }, [tags, searchQuery, order]);

  const handleCreateTag = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const normalized = normalizeTag(newTagName);

    if (!normalized) {
      toast.warning("Tag Name Required", "Please enter a tag name");
      return;
    }

    if (normalized.length > 30) {
      toast.warning("Tag Too Long", "Tag name must be 30 characters or less");
      return;
    }

    const validPattern = /^[a-zA-Z0-9_\-\s]+$/;
    if (!validPattern.test(normalized)) {
      toast.warning(
        "Invalid Characters",
        "Tags may only contain letters, numbers, spaces, hyphens, and underscores"
      );
      return;
    }

    const existingTag = tags.find(
      (t) => t.name.trim().toLowerCase() === normalized
    );
    if (existingTag && existingTag.tagId !== editing?.tagId) {
      toast.warning("Tag Already Exists", `Tag #${normalized} already exists`);
      return;
    }

    try {
      setIsCreating(true);
      const res = await onCreateTag(normalized, editing?.tagId);
      if (res.success && res.data) {
        if (editing) {
          setTags(tags.map(t => t.tagId === editing.tagId ? { ...t, name: normalized } : t));
          setEditing(null);
          setNewTagName("");
          toast.success("Tag renamed", "Updated across notes and tasks.");
          return;
        }
        addTag({ ...res.data, todoCount: 0 });
        setNewTagName("");
        toast.success(
          "Tag Created",
          `Tag #${res.data.name} was created successfully`
        );
      } else {
        toast.error("Could not save tag", res.message || "Unknown error");
      }
    } catch (err: unknown) {
      toast.error(
        "Error",
        err instanceof Error ? err.message : "Failed to create tag"
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenDelete = (tag: Tag) => {
    if (isDeleting) return;
    if (!prefs.confirmDelete) return void deleteTag(tag);
    setTagToDelete(tag);
    onOpen();
  };

  const deleteTag = async (tag: Tag) => {
    try {
      setIsDeleting(true);
      const res = await onDeleteTag(tag.tagId);
      if (res.success) {
        removeTag(tag.tagId, tag.name);
        toast.success(
          "Tag Deleted",
          `Tag #${tag.name} was removed from all notes and tasks`
        );
        onClose();
        setTagToDelete(null);
      } else {
        toast.error("Failed to Delete Tag", res.message || "Unknown error");
      }
    } catch (err: unknown) {
      toast.error(
        "Error",
        err instanceof Error ? err.message : "Failed to delete tag"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="page-gutter pt-5 pb-8 sm:pt-7">
      <div className="tag-manager max-w-4xl">
        <h1 className="page-title">Tags</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-dark-textSecondary">
          Organize your notes and tasks with shared tags.
        </p>

        <form className="tag-compose ui-tint" onSubmit={handleCreateTag}>
          <label htmlFor="tag-name" className="block font-semibold [overflow-wrap:anywhere]">
            {editing ? "Rename #" + editing.name : "Create a tag"}
          </label>
          <div className="tag-compose-fields">
            <Input
              id="tag-name"
              ref={input}
              aria-label="Tag name"
              placeholder="e.g. work, urgent, personal..."
              maxLength={30}
              value={newTagName}
              onValueChange={setNewTagName}
              startContent={<LuHash aria-hidden size={18} className="shrink-0 text-violet-600 dark:text-violet-300" />}
              variant="bordered"
              className="min-w-0 flex-1"
              classNames={{ input: "text-base", inputWrapper: "tag-input" }}
            />
            <Button
              type="submit"
              isLoading={isCreating}
              className="h-11 rounded-xl bg-violet-600 px-5 font-semibold text-white"
              startContent={!isCreating && (editing ? <LuCheck size={18} /> : <LuPlus size={18} />)}
            >
              {editing ? "Save name" : "Add Tag"}
            </Button>
            {editing && (
              <Button type="button" variant="light" isDisabled={isCreating} onPress={() => {
                setEditing(null);
                setNewTagName("");
              }}>Cancel</Button>
            )}
          </div>
        </form>

        <section aria-labelledby="tag-list-heading">
          <div className="tag-list-tools">
            <h2 id="tag-list-heading" className="flex items-baseline gap-2 font-semibold">
              {searchQuery.trim() ? "Results" : "All tags"}
              <span className="text-sm font-medium tabular-nums text-zinc-600 dark:text-dark-textSecondary">
                {searchQuery.trim() ? `${filteredTags.length} of ${tags.length}` : tags.length}
              </span>
            </h2>
            <SearchField label="Search tags" placeholder="Search tags..." value={searchQuery} onChange={setSearchQuery} />
            <Dropdown placement="bottom-end" classNames={{ content: overlayContent }}>
              <DropdownTrigger>
                <Button className="tag-sort" variant="bordered" aria-label="Sort tags">
                  <LuArrowUpDown size={16} />
                  <span>{sortOptions.find(option => option.key === order)?.label}</span>
                  <LuChevronDown size={16} />
                </Button>
              </DropdownTrigger>
              <DropdownMenu
                aria-label="Sort tags by"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[order]}
                onAction={key => setOrder(String(key))}
                itemClasses={{ base: overlayOption }}
              >
                {sortOptions.map(option => <DropdownItem key={option.key}>{option.label}</DropdownItem>)}
              </DropdownMenu>
            </Dropdown>
          </div>
          {!tags.length ? (
            <div className="empty-state">
              <IoPricetagsOutline />
              <h3>No tags created yet</h3>
              <p>Create a tag to group related notes and tasks.</p>
            </div>
          ) : !filteredTags.length ? (
            <div className="empty-state">
              <LuSearch />
              <h3>No tags found</h3>
              <p className="[overflow-wrap:anywhere]">No tags match “{searchQuery}”. Try a different search.</p>
            </div>
          ) : (
            <ul className="tag-directory ui-panel">
              {filteredTags.map(tag => (
                <li key={tag.tagId}>
                  <span className="tag-symbol" style={tagColor(tag.name)} aria-hidden>
                    <LuHash size={18} />
                  </span>
                  <span className="tag-label"><span className="sr-only">#</span>{tag.name}</span>
                  <span className="tag-usage">
                    <span>{tag.todoCount ?? 0} {tag.todoCount === 1 ? "task" : "tasks"}</span>
                    <span>{tag.noteCount ?? 0} {tag.noteCount === 1 ? "note" : "notes"}</span>
                  </span>
                  <div className="tag-actions">
                    <button
                      type="button"
                      aria-label={`Rename tag #${tag.name}`}
                      title={`Rename tag #${tag.name}`}
                      disabled={isCreating}
                      onClick={() => {
                        setEditing(tag);
                        setNewTagName(tag.name);
                        input.current?.focus();
                      }}
                    >
                      <LuPencil size={17} />
                    </button>
                    <button
                      type="button"
                      disabled={editing?.tagId === tag.tagId}
                      onClick={() => handleOpenDelete(tag)}
                      aria-label={`Delete tag #${tag.name}`}
                      title={`Delete tag #${tag.name}`}
                    >
                      <LuTrash2 size={17} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="sm" backdrop="opaque">
        <ModalContent>
          {() => (
            <>
              <ModalHeader className="text-light-textPrimary dark:text-dark-textPrimary">
                Delete Tag
              </ModalHeader>
              <ModalBody>
                <p className="text-sm text-light-textSecondary dark:text-dark-textSecondary">
                  Are you sure you want to delete{" "}
                  <span className="font-bold text-light-textPrimary dark:text-dark-textPrimary">
                    #{tagToDelete?.name}
                  </span>
                  ?
                </p>
                <p className="text-sm text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20 mt-2">
                  This removes the tag from {tagToDelete?.todoCount ?? 0} {tagToDelete?.todoCount === 1 ? "task" : "tasks"} and{" "}
                  {tagToDelete?.noteCount ?? 0} {tagToDelete?.noteCount === 1 ? "note" : "notes"}. Your notes and tasks will stay. This action cannot be undone.
                </p>
              </ModalBody>
              <ModalFooter>
                <Button
                  variant="bordered"
                  size="sm"
                  onPress={onClose}
                  isDisabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  color="danger"
                  size="sm"
                  isLoading={isDeleting}
                  onPress={() => tagToDelete && deleteTag(tagToDelete)}
                >
                  Delete Tag
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
