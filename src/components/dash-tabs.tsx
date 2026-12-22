"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/kit/tabs";

export default function DashTabs({ overview, health, activity }: { overview: React.ReactNode; health: React.ReactNode; activity: React.ReactNode }) {
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Executive overview</TabsTrigger>
        <TabsTrigger value="health">Team health</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">{overview}</TabsContent>
      <TabsContent value="health">{health}</TabsContent>
      <TabsContent value="activity">{activity}</TabsContent>
    </Tabs>
  );
}
