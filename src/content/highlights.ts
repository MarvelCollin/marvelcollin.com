export interface Highlight {
  value: string;
  label: string;
}

export const HIGHLIGHTS: Record<number, Highlight[]> = {
  2025: [
    { value: '25+', label: 'platforms' },
    { value: '5,000+', label: 'people' },
    { value: '7', label: 'campuses' },
  ],
  2024: [
    { value: '700+', label: 'students' },
    { value: '20+', label: 'subjects' },
  ],
};
