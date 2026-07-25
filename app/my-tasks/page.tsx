import type { Metadata } from "next";
import { TasksContent } from "./tasks-content";

export const metadata: Metadata = { title: "My Tasks" };

export default function MyTasksPage() {
  return <TasksContent />;
}
