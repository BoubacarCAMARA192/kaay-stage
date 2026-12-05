import { arbeitnowSource } from "./arbeitnow";
import { linkedinSource } from "./linkedin";
import { remotiveSource } from "./remotive";
import { senjobSource } from "./senjob";
import type { JobSource } from "../types";

const ALL_SOURCES: JobSource[] = [remotiveSource, arbeitnowSource, linkedinSource, senjobSource];

export function listSources(): JobSource[] {
  return ALL_SOURCES.filter((source) => source.enabled());
}
