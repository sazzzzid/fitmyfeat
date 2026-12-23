"use client";

import { useQuery } from "@tanstack/react-query";
import { gymHostnamesQuery, organizationWebsiteQuery, websiteSettingsQuery, websiteTemplatesQuery } from "@/features/platform-website/api/platform-website.queries";

export function useOrganizationWebsite(organizationId: string) {
  return useQuery(organizationWebsiteQuery(organizationId));
}

export function useWebsiteTemplates() {
  return useQuery(websiteTemplatesQuery());
}

export function useWebsiteSettings() {
  return useQuery(websiteSettingsQuery());
}

export function useGymHostnames(cursor: string) {
  return useQuery(gymHostnamesQuery(cursor));
}
