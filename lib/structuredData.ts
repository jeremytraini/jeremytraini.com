import { siteConfig } from "@/config/site";
import { getProjectUrl, type Project } from "@/lib/projects";

function absoluteUrl(path = "") {
  if (!path) return siteConfig.url;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${siteConfig.url}${path}`;
}

export function getWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    alternateName: siteConfig.applicationName,
    url: siteConfig.url,
    description: siteConfig.description,
    image: absoluteUrl("/images/me.jpg"),
  };
}

export function getPersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: siteConfig.name,
    url: siteConfig.url,
    image: absoluteUrl("/images/me.jpg"),
    description: siteConfig.description,
    email: siteConfig.email,
    jobTitle: siteConfig.jobTitle,
    homeLocation: {
      "@type": "Place",
      name: `${siteConfig.location.city}, ${siteConfig.location.region}, Australia`,
      address: {
        "@type": "PostalAddress",
        addressLocality: siteConfig.location.city,
        addressRegion: siteConfig.location.region,
        addressCountry: siteConfig.location.country,
      },
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: siteConfig.location.city,
      addressRegion: siteConfig.location.region,
      addressCountry: siteConfig.location.country,
    },
    hasOccupation: {
      "@type": "Occupation",
      name: siteConfig.jobTitle,
      occupationLocation: {
        "@type": "City",
        name: siteConfig.location.city,
      },
      skills: siteConfig.knowsAbout.join(", "),
    },
    worksFor: {
      "@type": "Organization",
      name: siteConfig.employer.name,
      sameAs: siteConfig.employer.url,
    },
    affiliation: [
      {
        "@type": "Organization",
        name: "Sunswift Racing",
        sameAs: "https://www.sunswift.com/",
      },
      {
        "@type": "Organization",
        name: "Commonwealth Bank of Australia",
        sameAs: "https://www.commbank.com.au",
      },
      {
        "@type": "Organization",
        name: "InfoTrack",
        sameAs: "https://www.infotrack.com.au",
      },
    ],
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "The University of New South Wales",
      sameAs: "https://www.unsw.edu.au",
    },
    hasCredential: siteConfig.degrees.map(({ title, field, result }) => ({
      "@type": "EducationalOccupationalCredential",
      name: [title, field, result].filter(Boolean).join(", "),
      credentialCategory: "degree",
      recognizedBy: {
        "@type": "CollegeOrUniversity",
        name: "The University of New South Wales",
      },
    })),
    knowsAbout: siteConfig.knowsAbout,
    award: siteConfig.awards,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "professional",
      email: siteConfig.email,
      url: siteConfig.url,
    },
    sameAs: [siteConfig.links.github, siteConfig.links.linkedin],
  };
}

export function getProfilePageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: siteConfig.title,
    url: siteConfig.url,
    description: siteConfig.description,
    mainEntity: getPersonSchema(),
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };
}

export function getProjectsCollectionSchema(projects: Project[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projects",
    url: `${siteConfig.url}/projects`,
    description:
      "Software projects and product work from Jeremy Traini across web, mobile, analytics, and platform engineering.",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteConfig.url}${getProjectUrl(project.id)}`,
        name: project.title,
      })),
    },
  };
}

export function getBreadcrumbSchema(project: Project) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Projects",
        item: `${siteConfig.url}/projects`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: project.title,
        item: `${siteConfig.url}${getProjectUrl(project.id)}`,
      },
    ],
  };
}

export function getProjectSchema(project: Project) {
  const projectUrl = `${siteConfig.url}${getProjectUrl(project.id)}`;
  const isPublicRepo = !project.isPrivate && project.githubRepo;
  const schemaType = isPublicRepo ? "SoftwareSourceCode" : "CreativeWork";
  const sameAs = [
    project.liveLink,
    project.figmaLink,
    project.appStoreUrl,
    isPublicRepo ? `${siteConfig.links.github}/${project.githubRepo}` : null,
  ].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: project.title,
    headline: project.title,
    description: project.description,
    url: projectUrl,
    image: absoluteUrl(project.imageUrl),
    author: {
      "@type": "Person",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    creator: {
      "@type": "Person",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    inLanguage: "en-AU",
    keywords: project.technologies.join(", "),
    programmingLanguage: project.technologies,
    about: project.subtitle,
    sameAs,
    isPartOf: {
      "@type": "CollectionPage",
      name: "Projects",
      url: `${siteConfig.url}/projects`,
    },
  };
}
