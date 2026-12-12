import experiences from "@/data/experiences.yaml";

export interface Experience {
  name: string;
  role: string;
  duration: string;
  website: string;
  logo: string;
}

export function getExperiences() {
  return [...(experiences as Experience[])];
}
