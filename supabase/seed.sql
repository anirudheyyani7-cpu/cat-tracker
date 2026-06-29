-- ============================================================
-- CATalyse — Syllabus Seed Data
-- Run after schema.sql to populate the CAT syllabus reference data.
-- ============================================================

-- VARC section
do $$
declare
  varc_id uuid;
  dilr_id uuid;
  qa_id uuid;
  topic_id uuid;
begin

-- Sections
insert into sections (id, name) values
  (uuid_generate_v4(), 'VARC'),
  (uuid_generate_v4(), 'DILR'),
  (uuid_generate_v4(), 'QA')
on conflict (name) do nothing;

select id into varc_id from sections where name = 'VARC';
select id into dilr_id from sections where name = 'DILR';
select id into qa_id  from sections where name = 'QA';

-- ── VARC Topics ──
insert into topics (id, section_id, name) values
  (uuid_generate_v4(), varc_id, 'Reading Comprehension'),
  (uuid_generate_v4(), varc_id, 'Para Jumbles'),
  (uuid_generate_v4(), varc_id, 'Para Summary'),
  (uuid_generate_v4(), varc_id, 'Odd One Out'),
  (uuid_generate_v4(), varc_id, 'Critical Reasoning'),
  (uuid_generate_v4(), varc_id, 'Sentence Completion');

-- Subtopics for Reading Comprehension
select id into topic_id from topics where name = 'Reading Comprehension' and section_id = varc_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Main Idea & Title'),
  (topic_id, 'Inference Questions'),
  (topic_id, 'Tone & Attitude'),
  (topic_id, 'Vocabulary in Context'),
  (topic_id, 'Passage Structure');

select id into topic_id from topics where name = 'Para Jumbles' and section_id = varc_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Sentence Connectors'),
  (topic_id, 'Contextual Clues'),
  (topic_id, 'Mandatory Pairs');

select id into topic_id from topics where name = 'Critical Reasoning' and section_id = varc_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Assumptions'),
  (topic_id, 'Strengthen / Weaken'),
  (topic_id, 'Conclusion'),
  (topic_id, 'Inference'),
  (topic_id, 'Bold-faced Statements');

-- ── DILR Topics ──
insert into topics (id, section_id, name) values
  (uuid_generate_v4(), dilr_id, 'Tables'),
  (uuid_generate_v4(), dilr_id, 'Bar Graphs'),
  (uuid_generate_v4(), dilr_id, 'Pie Charts'),
  (uuid_generate_v4(), dilr_id, 'Line Graphs'),
  (uuid_generate_v4(), dilr_id, 'Caselets'),
  (uuid_generate_v4(), dilr_id, 'Seating Arrangement'),
  (uuid_generate_v4(), dilr_id, 'Logical Sequence'),
  (uuid_generate_v4(), dilr_id, 'Binary Logic'),
  (uuid_generate_v4(), dilr_id, 'Venn Diagrams'),
  (uuid_generate_v4(), dilr_id, 'Cubes & Dice'),
  (uuid_generate_v4(), dilr_id, 'Clocks & Calendars'),
  (uuid_generate_v4(), dilr_id, 'Blood Relations');

select id into topic_id from topics where name = 'Seating Arrangement' and section_id = dilr_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Linear'),
  (topic_id, 'Circular'),
  (topic_id, 'Facing In/Out'),
  (topic_id, 'Multi-row');

-- ── QA Topics ──
insert into topics (id, section_id, name) values
  (uuid_generate_v4(), qa_id, 'Number Systems'),
  (uuid_generate_v4(), qa_id, 'Arithmetic'),
  (uuid_generate_v4(), qa_id, 'Algebra'),
  (uuid_generate_v4(), qa_id, 'Geometry & Mensuration'),
  (uuid_generate_v4(), qa_id, 'Modern Math'),
  (uuid_generate_v4(), qa_id, 'Time Speed Distance'),
  (uuid_generate_v4(), qa_id, 'Time & Work'),
  (uuid_generate_v4(), qa_id, 'Logarithms'),
  (uuid_generate_v4(), qa_id, 'Inequalities'),
  (uuid_generate_v4(), qa_id, 'Coordinate Geometry'),
  (uuid_generate_v4(), qa_id, 'Trigonometry');

select id into topic_id from topics where name = 'Number Systems' and section_id = qa_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Divisibility'),
  (topic_id, 'Remainders'),
  (topic_id, 'Factorials'),
  (topic_id, 'HCF & LCM'),
  (topic_id, 'Base Conversions');

select id into topic_id from topics where name = 'Arithmetic' and section_id = qa_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Percentages'),
  (topic_id, 'Profit & Loss'),
  (topic_id, 'Simple & Compound Interest'),
  (topic_id, 'Ratio & Proportion'),
  (topic_id, 'Averages'),
  (topic_id, 'Mixtures & Alligations');

select id into topic_id from topics where name = 'Geometry & Mensuration' and section_id = qa_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Triangles'),
  (topic_id, 'Circles'),
  (topic_id, 'Quadrilaterals'),
  (topic_id, 'Polygons'),
  (topic_id, 'Solid Geometry');

select id into topic_id from topics where name = 'Modern Math' and section_id = qa_id;
insert into subtopics (topic_id, name) values
  (topic_id, 'Permutations & Combinations'),
  (topic_id, 'Probability'),
  (topic_id, 'Set Theory');

end;
$$;
