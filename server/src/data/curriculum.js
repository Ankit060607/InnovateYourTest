// School curriculum used for dropdowns and for AI question generation.
// Chapters are listed for the main subjects. For other subjects the dropdown shows "Full syllabus".
const M = {
  6: ['Knowing Our Numbers', 'Whole Numbers', 'Playing with Numbers', 'Basic Geometrical Ideas', 'Understanding Elementary Shapes', 'Integers', 'Fractions', 'Decimals', 'Data Handling', 'Mensuration', 'Algebra', 'Ratio and Proportion', 'Symmetry', 'Practical Geometry'],
  7: ['Integers', 'Fractions and Decimals', 'Data Handling', 'Simple Equations', 'Lines and Angles', 'The Triangle and its Properties', 'Congruence of Triangles', 'Comparing Quantities', 'Rational Numbers', 'Practical Geometry', 'Perimeter and Area', 'Algebraic Expressions', 'Exponents and Powers', 'Symmetry', 'Visualising Solid Shapes'],
  8: ['Rational Numbers', 'Linear Equations in One Variable', 'Understanding Quadrilaterals', 'Practical Geometry', 'Data Handling', 'Squares and Square Roots', 'Cubes and Cube Roots', 'Comparing Quantities', 'Algebraic Expressions and Identities', 'Visualising Solid Shapes', 'Mensuration', 'Exponents and Powers', 'Direct and Inverse Proportions', 'Factorisation', 'Introduction to Graphs', 'Playing with Numbers'],
  9: ['Number Systems', 'Polynomials', 'Coordinate Geometry', 'Linear Equations in Two Variables', "Introduction to Euclid's Geometry", 'Lines and Angles', 'Triangles', 'Quadrilaterals', 'Circles', "Heron's Formula", 'Surface Areas and Volumes', 'Statistics'],
  10: ['Real Numbers', 'Polynomials', 'Pair of Linear Equations in Two Variables', 'Quadratic Equations', 'Arithmetic Progressions', 'Triangles', 'Coordinate Geometry', 'Introduction to Trigonometry', 'Some Applications of Trigonometry', 'Circles', 'Areas Related to Circles', 'Surface Areas and Volumes', 'Statistics', 'Probability'],
  11: ['Sets', 'Relations and Functions', 'Trigonometric Functions', 'Complex Numbers and Quadratic Equations', 'Linear Inequalities', 'Permutations and Combinations', 'Binomial Theorem', 'Sequences and Series', 'Straight Lines', 'Conic Sections', 'Introduction to Three Dimensional Geometry', 'Limits and Derivatives', 'Statistics', 'Probability'],
  12: ['Relations and Functions', 'Inverse Trigonometric Functions', 'Matrices', 'Determinants', 'Continuity and Differentiability', 'Application of Derivatives', 'Integrals', 'Application of Integrals', 'Differential Equations', 'Vector Algebra', 'Three Dimensional Geometry', 'Linear Programming', 'Probability'],
};
const S = {
  6: ['Food: Where Does It Come From?', 'Components of Food', 'Fibre to Fabric', 'Sorting Materials into Groups', 'Separation of Substances', 'Changes Around Us', 'Getting to Know Plants', 'Body Movements', 'The Living Organisms and Their Surroundings', 'Motion and Measurement of Distances', 'Light, Shadows and Reflections', 'Electricity and Circuits', 'Fun with Magnets', 'Water', 'Air Around Us', 'Garbage In, Garbage Out'],
  7: ['Nutrition in Plants', 'Nutrition in Animals', 'Fibre to Fabric', 'Heat', 'Acids, Bases and Salts', 'Physical and Chemical Changes', 'Weather, Climate and Adaptations', 'Winds, Storms and Cyclones', 'Soil', 'Respiration in Organisms', 'Transportation in Animals and Plants', 'Reproduction in Plants', 'Motion and Time', 'Electric Current and its Effects', 'Light', 'Water: A Precious Resource', 'Forests: Our Lifeline', 'Wastewater Story'],
  8: ['Crop Production and Management', 'Microorganisms: Friend and Foe', 'Synthetic Fibres and Plastics', 'Materials: Metals and Non-Metals', 'Coal and Petroleum', 'Combustion and Flame', 'Conservation of Plants and Animals', 'Cell: Structure and Functions', 'Reproduction in Animals', 'Reaching the Age of Adolescence', 'Force and Pressure', 'Friction', 'Sound', 'Chemical Effects of Electric Current', 'Some Natural Phenomena', 'Light', 'Stars and the Solar System', 'Pollution of Air and Water'],
  9: ['Matter in Our Surroundings', 'Is Matter Around Us Pure?', 'Atoms and Molecules', 'Structure of the Atom', 'The Fundamental Unit of Life', 'Tissues', 'Motion', 'Force and Laws of Motion', 'Gravitation', 'Work and Energy', 'Sound', 'Improvement in Food Resources'],
  10: ['Chemical Reactions and Equations', 'Acids, Bases and Salts', 'Metals and Non-metals', 'Carbon and its Compounds', 'Life Processes', 'Control and Coordination', 'How do Organisms Reproduce?', 'Heredity', 'Light: Reflection and Refraction', 'The Human Eye and the Colourful World', 'Electricity', 'Magnetic Effects of Electric Current', 'Our Environment'],
};
const PHY = {
  11: ['Units and Measurements', 'Motion in a Straight Line', 'Motion in a Plane', 'Laws of Motion', 'Work, Energy and Power', 'System of Particles and Rotational Motion', 'Gravitation', 'Mechanical Properties of Solids', 'Mechanical Properties of Fluids', 'Thermal Properties of Matter', 'Thermodynamics', 'Kinetic Theory', 'Oscillations', 'Waves'],
  12: ['Electric Charges and Fields', 'Electrostatic Potential and Capacitance', 'Current Electricity', 'Moving Charges and Magnetism', 'Magnetism and Matter', 'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves', 'Ray Optics and Optical Instruments', 'Wave Optics', 'Dual Nature of Radiation and Matter', 'Atoms', 'Nuclei', 'Semiconductor Electronics'],
};
const CHEM = {
  11: ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements and Periodicity', 'Chemical Bonding and Molecular Structure', 'Thermodynamics', 'Equilibrium', 'Redox Reactions', 'Organic Chemistry: Basic Principles and Techniques', 'Hydrocarbons'],
  12: ['Solutions', 'Electrochemistry', 'Chemical Kinetics', 'The d- and f-Block Elements', 'Coordination Compounds', 'Haloalkanes and Haloarenes', 'Alcohols, Phenols and Ethers', 'Aldehydes, Ketones and Carboxylic Acids', 'Amines', 'Biomolecules'],
};
const BIO = {
  11: ['The Living World', 'Biological Classification', 'Plant Kingdom', 'Animal Kingdom', 'Morphology of Flowering Plants', 'Anatomy of Flowering Plants', 'Cell: The Unit of Life', 'Cell Cycle and Cell Division', 'Photosynthesis in Higher Plants', 'Respiration in Plants', 'Breathing and Exchange of Gases', 'Neural Control and Coordination'],
  12: ['Sexual Reproduction in Flowering Plants', 'Human Reproduction', 'Reproductive Health', 'Principles of Inheritance and Variation', 'Molecular Basis of Inheritance', 'Evolution', 'Human Health and Disease', 'Biotechnology: Principles and Processes', 'Organisms and Populations', 'Ecosystem', 'Biodiversity and Conservation'],
};

const primary = (c) => ({ 'English': [], 'Hindi': [], 'Mathematics': [], 'EVS': [] });
const sub = (list) => Object.fromEntries(list.map(([n, ch]) => [n, ch || []]));

export const SCHOOL = {};
for (let c = 1; c <= 5; c++) SCHOOL[`Class ${c}`] = sub([['Mathematics'], ['English'], ['Hindi'], ['EVS']]);
for (let c = 6; c <= 8; c++) SCHOOL[`Class ${c}`] = sub([['Mathematics', M[c]], ['Science', S[c]], ['English'], ['Hindi'], ['Social Science'], ['Sanskrit']]);
SCHOOL['Class 9'] = sub([['Mathematics', M[9]], ['Science', S[9]], ['English'], ['Hindi'], ['Social Science'], ['Information Technology']]);
SCHOOL['Class 10'] = sub([['Mathematics', M[10]], ['Science', S[10]], ['English'], ['Hindi'], ['Social Science'], ['Information Technology']]);
SCHOOL['Class 11'] = sub([['Mathematics', M[11]], ['Physics', PHY[11]], ['Chemistry', CHEM[11]], ['Biology', BIO[11]], ['English'], ['Accountancy'], ['Business Studies'], ['Economics'], ['Computer Science']]);
SCHOOL['Class 12'] = sub([['Mathematics', M[12]], ['Physics', PHY[12]], ['Chemistry', CHEM[12]], ['Biology', BIO[12]], ['English'], ['Accountancy'], ['Business Studies'], ['Economics'], ['Computer Science']]);

export const COLLEGE = {
  'B.Tech CSE': sub([['Data Structures'], ['Algorithms'], ['Operating Systems'], ['DBMS'], ['Computer Networks'], ['Engineering Mathematics'], ['Engineering Physics'], ['Programming in C'], ['Object Oriented Programming']]),
  'B.Tech ECE': sub([['Digital Electronics'], ['Analog Circuits'], ['Signals and Systems'], ['Network Theory'], ['Engineering Mathematics'], ['Communication Systems']]),
  'B.Tech Mechanical': sub([['Thermodynamics'], ['Strength of Materials'], ['Fluid Mechanics'], ['Engineering Mechanics'], ['Engineering Mathematics'], ['Manufacturing Processes']]),
  'B.Tech Civil': sub([['Engineering Mechanics'], ['Surveying'], ['Structural Analysis'], ['Fluid Mechanics'], ['Engineering Mathematics'], ['Concrete Technology']]),
  'B.Com': sub([['Financial Accounting'], ['Business Law'], ['Economics'], ['Cost Accounting'], ['Business Statistics'], ['Income Tax']]),
  'BCA': sub([['Programming in C'], ['Data Structures'], ['DBMS'], ['Computer Networks'], ['Mathematics'], ['Web Technology']]),
  'BBA': sub([['Principles of Management'], ['Marketing Management'], ['Financial Management'], ['Business Economics'], ['Business Statistics'], ['Organisational Behaviour']]),
  'B.Sc': sub([['Physics'], ['Chemistry'], ['Mathematics'], ['Botany'], ['Zoology'], ['Computer Science']]),
  'BA': sub([['English Literature'], ['History'], ['Political Science'], ['Sociology'], ['Economics'], ['Hindi']]),
};
export const LEVELS = { ...SCHOOL, ...COLLEGE };
export const EXAMS = ['FA1', 'FA2', 'Mid Term', 'FA3', 'FA4', 'End Term'];
export const CLASS_PRESETS = [...Object.keys(SCHOOL), ...Object.keys(COLLEGE)];
export const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

// "class 10 maths 50 questions" -> { level, subject, count }
export function parseRequest(text = '') {
  const t = text.toLowerCase();
  const cls = t.match(/(?:class|std|grade)?\s*(\d{1,2})\s*(?:th|st|nd|rd)?\b/);
  const num = [...t.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const count = (t.match(/(\d{1,3})\s*(?:q\b|qs\b|question|prashn|sawal)/) || [])[1];
  let level = null;
  const c = t.match(/(?:class|std|grade)\s*(\d{1,2})/) || t.match(/\b(\d{1,2})\s*(?:th|st|nd|rd)\b/);
  if (c && SCHOOL[`Class ${c[1]}`]) level = `Class ${c[1]}`;
  else for (const k of Object.keys(COLLEGE)) if (t.includes(k.toLowerCase())) level = k;
  const alias = { maths: 'Mathematics', math: 'Mathematics', ganit: 'Mathematics', sci: 'Science', physics: 'Physics', chem: 'Chemistry', bio: 'Biology', sst: 'Social Science', social: 'Social Science', eng: 'English', dbms: 'DBMS', os: 'Operating Systems' };
  let subject = null;
  if (level) {
    const subs = Object.keys(LEVELS[level]);
    subject = subs.find((s) => t.includes(s.toLowerCase())) || subs.find((s) => Object.entries(alias).some(([a, f]) => f === s && new RegExp(`\\b${a}\\b`).test(t))) || null;
  }
  return { level, subject, count: count ? Math.min(Number(count), 50) : null };
}
