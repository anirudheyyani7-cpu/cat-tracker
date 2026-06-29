/**
 * Full CAT exam syllabus used to seed the Supabase database.
 * This is reference data — users track progress against it, never edit it.
 */

export const CAT_SECTIONS = [
  { name: 'VARC', description: 'Verbal Ability and Reading Comprehension' },
  { name: 'DILR', description: 'Data Interpretation and Logical Reasoning' },
  { name: 'QA', description: 'Quantitative Aptitude' },
] as const

export type SectionName = (typeof CAT_SECTIONS)[number]['name']

export const CAT_TOPICS: Record<SectionName, { name: string; subtopics: string[] }[]> = {
  VARC: [
    {
      name: 'Reading Comprehension',
      subtopics: [
        'Main Idea & Title',
        'Inference Questions',
        'Tone & Attitude',
        'Vocabulary in Context',
        'Passage Structure',
      ],
    },
    {
      name: 'Para Jumbles',
      subtopics: ['Sentence Connectors', 'Contextual Clues', 'Mandatory Pairs'],
    },
    {
      name: 'Para Summary',
      subtopics: ['Central Idea Identification', 'Elimination Strategy'],
    },
    {
      name: 'Odd One Out',
      subtopics: ['Theme Consistency', 'Logical Flow'],
    },
    {
      name: 'Critical Reasoning',
      subtopics: [
        'Assumptions',
        'Strengthen / Weaken',
        'Conclusion',
        'Inference',
        'Bold-faced Statements',
      ],
    },
    {
      name: 'Sentence Completion',
      subtopics: ['Fill in the Blanks', 'Word Usage', 'Contextual Vocabulary'],
    },
  ],
  DILR: [
    { name: 'Tables', subtopics: ['Simple Tables', 'Complex / Conditional Tables'] },
    { name: 'Bar Graphs', subtopics: ['Simple Bar', 'Stacked Bar', 'Grouped Bar'] },
    { name: 'Pie Charts', subtopics: ['Single Pie', 'Multiple Pies'] },
    { name: 'Line Graphs', subtopics: ['Single Line', 'Multiple Lines'] },
    {
      name: 'Caselets',
      subtopics: ['Data Caselets', 'Mixed Graphs'],
    },
    {
      name: 'Seating Arrangement',
      subtopics: ['Linear', 'Circular', 'Facing In/Out', 'Multi-row'],
    },
    { name: 'Logical Sequence', subtopics: ['Ordering', 'Scheduling', 'Ranking'] },
    { name: 'Binary Logic', subtopics: ['Knights & Knaves', 'Truth Tellers'] },
    { name: 'Venn Diagrams', subtopics: ['Two Sets', 'Three Sets'] },
    { name: 'Cubes & Dice', subtopics: ['Painted Cubes', 'Dice Rolling'] },
    { name: 'Clocks & Calendars', subtopics: ['Clock Angles', 'Calendar Math'] },
    { name: 'Blood Relations', subtopics: ['Family Tree', 'Coded Blood Relations'] },
  ],
  QA: [
    { name: 'Number Systems', subtopics: ['Divisibility', 'Remainders', 'Factorials', 'HCF & LCM', 'Base Conversions'] },
    {
      name: 'Arithmetic',
      subtopics: [
        'Percentages',
        'Profit & Loss',
        'Simple & Compound Interest',
        'Ratio & Proportion',
        'Averages',
        'Mixtures & Alligations',
      ],
    },
    { name: 'Algebra', subtopics: ['Linear Equations', 'Quadratic Equations', 'Polynomials', 'Functions', 'Sequences & Series'] },
    {
      name: 'Geometry & Mensuration',
      subtopics: ['Triangles', 'Circles', 'Quadrilaterals', 'Polygons', 'Solid Geometry'],
    },
    { name: 'Modern Math', subtopics: ['Permutations & Combinations', 'Probability', 'Set Theory'] },
    { name: 'Time Speed Distance', subtopics: ['Relative Speed', 'Trains', 'Boats & Streams', 'Circular Track'] },
    { name: 'Time & Work', subtopics: ['Work Efficiency', 'Pipes & Cisterns', 'Wages'] },
    { name: 'Logarithms', subtopics: ['Log Properties', 'Log Equations', 'Natural Log'] },
    { name: 'Inequalities', subtopics: ['Linear Inequalities', 'Quadratic Inequalities', 'Modulus'] },
    { name: 'Coordinate Geometry', subtopics: ['Lines', 'Circles', 'Parabola', 'Distance & Section Formula'] },
    { name: 'Trigonometry', subtopics: ['Identities', 'Heights & Distances'] },
  ],
}
