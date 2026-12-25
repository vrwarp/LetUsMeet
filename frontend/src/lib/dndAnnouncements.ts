import type { Announcements } from "@dnd-kit/core";

/**
 * Screen-reader announcements for the sortable time-slot lists. dnd-kit emits
 * these to a live region as the user picks up, moves, drops, or cancels a drag,
 * describing reorder operations in human terms (in place of the default
 * generic instructions).
 */
export const dragAnnouncements: Announcements = {
  onDragStart() {
    return "Picked up time slot. Use arrow keys to move, Space or Enter to drop, or Escape to cancel.";
  },
  onDragOver({ over }) {
    if (over) {
      return "Time slot moved over a new position.";
    }
    return "Time slot is no longer over a drop position.";
  },
  onDragEnd({ over }) {
    if (over) {
      return "Time slot dropped. Order updated.";
    }
    return "Time slot dropped.";
  },
  onDragCancel() {
    return "Reordering canceled. Time slot returned to its original position.";
  },
};

export default dragAnnouncements;
