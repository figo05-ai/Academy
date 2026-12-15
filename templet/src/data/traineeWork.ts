import { trainingPageData } from "./training";

export type TraineeWorkCategory = "landscape" | "irrigation" | "technical-office";

export interface TraineeWorkGallery {
  id: TraineeWorkCategory;
  title: string;
  rows: string[][];
}

function buildImageRows(folder: string, count: number, rowCount: number): string[][] {
  const images = Array.from(
    { length: count },
    (_, index) => `/images/trainee-work/${folder}/${index + 1}.webp`
  );
  const baseSize = Math.floor(count / rowCount);
  const remainder = count % rowCount;
  let cursor = 0;

  return Array.from({ length: rowCount }, (_, rowIndex) => {
    const size = baseSize + (rowIndex < remainder ? 1 : 0);
    const row = images.slice(cursor, cursor + size);
    cursor += size;
    return row;
  });
}

export const traineeWorkGalleries: Record<TraineeWorkCategory, TraineeWorkGallery> = {
  landscape: {
    id: "landscape",
    title: "أعمال تصميم اللآندسكيب",
    rows: [
      trainingPageData.traineeWork.projectsRow1,
      trainingPageData.traineeWork.projectsRow2,
    ],
  },
  irrigation: {
    id: "irrigation",
    title: "أعمال شبكات الري",
    rows: buildImageRows("irrigation", 42, 2),
  },
  "technical-office": {
    id: "technical-office",
    title: "أعمال المكتب الفني",
    rows: buildImageRows("technical-office", 109, 3),
  },
};

export type TrainingProgramKey =
  | "landscape_design"
  | "technical_office_diploma"
  | "irrigation";

export const traineeWorkByProgram: Record<
  TrainingProgramKey,
  {
    category: TraineeWorkCategory;
    pathwayHeading: string;
    pathwaySubtitle: string;
    courseHeadingPrefix: string;
  }
> = {
  landscape_design: {
    category: "landscape",
    pathwayHeading: "أعمال متدربين كورس تصميم اللآندسكيب",
    pathwaySubtitle:
      "نماذج حقيقية من مشاريع ومخططات متدربينا في مسار تصميم اللآندسكيب ثنائي وثلاثي الأبعاد.",
    courseHeadingPrefix: "أعمال متدربين كورس",
  },
  technical_office_diploma: {
    category: "technical-office",
    pathwayHeading: "أعمال متدربين دبلومة المكتب الفني الشاملة",
    pathwaySubtitle:
      "نماذج تطبيقية من أعمال متدربينا في دبلومة المكتب الفني: المخططات التنفيذية، الحصر، والمقايسات.",
    courseHeadingPrefix: "أعمال متدربين",
  },
  irrigation: {
    category: "irrigation",
    pathwayHeading: "أعمال متدربين كورس تصميم شبكات الري",
    pathwaySubtitle:
      "نماذج من مشروعات متدربينا في تصميم شبكات الري، الحسابات الهيدروليكية، ومخططات التنفيذ.",
    courseHeadingPrefix: "أعمال متدربين كورس",
  },
};

/** CSP-friendly static source lookup by program key. */
export function getTraineeWorkForProgram(program?: string | null) {
  if (program === "landscape_design" || program === "technical_office_diploma" || program === "irrigation") {
    return {
      gallery: traineeWorkGalleries[traineeWorkByProgram[program].category],
      meta: traineeWorkByProgram[program],
    };
  }
  return null;
}
