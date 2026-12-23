"use client";

import { useQuery } from "@tanstack/react-query";
import { myWebsiteQuery, myWebsiteTemplatesQuery, publicWebsiteQuery } from "@/features/gym-website/api/gym-website.queries";

export function useMyWebsite() {
  return useQuery(myWebsiteQuery());
}

export function useMyWebsiteTemplates() {
  return useQuery(myWebsiteTemplatesQuery());
}

export function usePublicWebsite(subdomain: string) {
  return useQuery(publicWebsiteQuery(subdomain));
}
