import { siteConfig } from "@/config/site";

const labels = { github: "GitHub", linkedin: "LinkedIn" };

export default function SocialLink({ site, source }: { site: keyof typeof labels; source: string }) {
  return (
    <a
      href={siteConfig.links[site]}
      target="_blank"
      rel="me noopener"
      data-analytics-click="social_click"
      data-analytics-props={JSON.stringify({
        source,
        intent: "view_profile",
        destination_type: "external_profile",
        destination_label: site,
      })}
    >
      {labels[site]}
    </a>
  );
}
