// A gym's website host, DNS and template shapes. The owner website screens (gym-website) and the admin
// organization website screens (platform-website) both use them.
export interface WebsiteTemplate {
  code: string;
  name: string;
  isActive: boolean;
}

export interface WebsiteTemplateList {
  templates: WebsiteTemplate[];
}

export interface DnsRecord {
  type: "CNAME" | "TXT";
  host: string;
  value: string;
}

export interface GymWebsite {
  gymId: string;
  apexDomain: string | null;
  hostname: string | null;
  subdomain: string | null;
  subdomainActive: boolean;
  customDomain: string | null;
  customVerifiedAt: string | null;
  customActive: boolean;
  published: boolean;
  templateCode: string | null;
  ssl: {
    subdomain: "unavailable" | "active";
    custom: "none" | "pending" | "active";
  };
  dns: {
    subdomain: DnsRecord | null;
    custom: { cname: DnsRecord; txt: DnsRecord } | null;
  };
}
