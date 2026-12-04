import { arbeitnowSource } from "./arbeitnow";
import { linkedinSource } from "./linkedin";
import { remotiveSource } from "./remotive";
import type { JobSource } from "../types";

const ALL_SOURCES: JobSource[] = [remotiveSource, arbeitnowSource, linkedinSource];

export function listSources(): JobSource[] {
  return ALL_SOURCES.filter((source) => source.enabled());
}
