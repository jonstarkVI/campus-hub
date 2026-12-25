import type {
  CampusStoreState,
  Department,
  DeptSection,
  Group,
  GroupKind,
  HostelBlock,
  Message,
  User,
} from '../types/campus';

export const DATA_SCHEMA_VERSION = 'v7_demo_cse_mech_8blocks';

export const BUILT_IN_ADMINS: User[] = [
  {
    id: 'admin-community-lead',
    name: 'Community Lead',
    email: 'admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Community Lead',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'admin-academics',
    name: 'Academic Admin',
    email: 'academics.admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Academic Admin',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'admin-placements',
    name: 'Placements Admin',
    email: 'placements.admin@university.edu',
    password: 'Admin@1234',
    role: 'admin',
    adminTitle: 'Placements Admin',
    departmentId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEMO_STUDENTS: User[] = [
  {
    id: 'stu_aarav_cse2',
    name: 'Aarav',
    email: 'cse2.student@university.edu',
    password: 'Student@1234',
    role: 'student',
    gender: 'male',
    departmentId: 'dept_cse',
    year: 2,
    residence: 'hostel',
    hostelType: 'mens',
    hostelBlockId: 'block_mens_a',
    createdAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'stu_diya_cse1',
    name: 'Diya',
    email: 'cse1.student@university.edu',
    password: 'Student@1234',
    role: 'student',
    gender: 'female',
    departmentId: 'dept_cse',
    year: 1,
    residence: 'hostel',
    hostelType: 'womens',
    hostelBlockId: 'block_womens_a',
    createdAt: '2026-08-01T09:10:00.000Z',
  },
  {
    id: 'stu_rohan_mech3',
    name: 'Rohan',
    email: 'mech3.student@university.edu',
    password: 'Student@1234',
    role: 'student',
    gender: 'male',
    departmentId: 'dept_mech',
    year: 3,
    residence: 'hostel',
    hostelType: 'mens',
    hostelBlockId: 'block_mens_b',
    createdAt: '2026-08-01T09:20:00.000Z',
  },
  {
    id: 'stu_meera_cse4',
    name: 'Meera',
    email: 'cse4.student@university.edu',
    password: 'Student@1234',
    role: 'student',
    gender: 'female',
    departmentId: 'dept_cse',
    year: 4,
    residence: 'hostel',
    hostelType: 'womens',
    hostelBlockId: 'block_womens_d',
    createdAt: '2026-08-01T09:30:00.000Z',
  },
];

function minsAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

export function createDemoSeedState(): CampusStoreState {
  const departments: Department[] = [
    { id: 'dept_cse', name: 'CSE' },
    { id: 'dept_mech', name: 'MECH' },
  ];

  const hostelBlocks: HostelBlock[] = [
    { id: 'block_mens_a', name: 'Block A', hostelType: 'mens' },
    { id: 'block_mens_b', name: 'Block B', hostelType: 'mens' },
    { id: 'block_mens_c', name: 'Block C', hostelType: 'mens' },
    { id: 'block_mens_d', name: 'Block D', hostelType: 'mens' },
    { id: 'block_womens_a', name: 'Block A', hostelType: 'womens' },
    { id: 'block_womens_b', name: 'Block B', hostelType: 'womens' },
    { id: 'block_womens_c', name: 'Block C', hostelType: 'womens' },
    { id: 'block_womens_d', name: 'Block D', hostelType: 'womens' },
  ];

  const createdAt = minsAgo(60 * 24 * 10);
  const groups: Group[] = [];

  // 1. Universal Groups (2)
  groups.push(
    {
      id: 'grp_general_chat',
      name: 'General Chat',
      kind: 'chat',
      description: 'Campus-wide discussions for every student and admin',
      scope: 'universal',
      parentId: null,
      visibility: {
        mode: 'universal',
        departmentIds: [],
        years: [],
        hostelTypes: [],
        hostelBlockIds: [],
        allowedUserIds: [],
        excludedUserIds: [],
      },
      createdAt,
      createdBy: 'admin-community-lead',
    },
    {
      id: 'grp_placements',
      name: 'Placement Updates & Stats',
      kind: 'broadcast',
      description: 'Official placement drives, shortlists & annual stats',
      scope: 'universal',
      parentId: null,
      visibility: {
        mode: 'universal',
        departmentIds: [],
        years: [],
        hostelTypes: [],
        hostelBlockIds: [],
        allowedUserIds: [],
        excludedUserIds: [],
      },
      settings: { adminsOnly: true },
      createdAt,
      createdBy: 'admin-placements',
    }
  );

  // 2. Hostel Block Groups (2 per block x 8 blocks = 16) + Day Scholars Lounge
  for (const block of hostelBlocks) {
    groups.push(
      {
        id: `grp_${block.id}_cleaning`,
        name: 'Cleaning',
        kind: 'chat',
        description: `Housekeeping & cleaning schedule for ${block.hostelType === 'mens' ? "Men's" : "Women's"} ${block.name}`,
        scope: 'hostel',
        parentId: null,
        visibility: {
          mode: 'restricted',
          departmentIds: [],
          years: [],
          hostelTypes: [block.hostelType],
          hostelBlockIds: [block.id],
          allowedUserIds: [],
          excludedUserIds: [],
        },
        createdAt,
        createdBy: 'admin-community-lead',
      },
      {
        id: `grp_${block.id}_warden`,
        name: 'Warden Connect',
        kind: 'chat',
        description: `Direct updates & requests for ${block.hostelType === 'mens' ? "Men's" : "Women's"} ${block.name}`,
        scope: 'hostel',
        parentId: null,
        visibility: {
          mode: 'restricted',
          departmentIds: [],
          years: [],
          hostelTypes: [block.hostelType],
          hostelBlockIds: [block.id],
          allowedUserIds: [],
          excludedUserIds: [],
        },
        createdAt,
        createdBy: 'admin-community-lead',
      }
    );
  }

  groups.push({
    id: 'grp_day_scholars_lounge',
    name: 'Day Scholars Lounge',
    kind: 'chat',
    description: 'Bus timings, commute updates & campus lounge for Day Scholars',
    scope: 'hostel',
    parentId: null,
    visibility: {
      mode: 'restricted',
      departmentIds: [],
      years: [],
      hostelTypes: ['day_scholar'],
      hostelBlockIds: [],
      allowedUserIds: [],
      excludedUserIds: [],
    },
    createdAt,
    createdBy: 'admin-community-lead',
  });

  // Helper to push department groups cleanly
  function addDeptGroup(
    id: string,
    name: string,
    deptId: string,
    years: number[],
    deptSection: DeptSection,
    kind: GroupKind = 'chat'
  ) {
    groups.push({
      id,
      name,
      kind,
      scope: 'department',
      parentId: null,
      deptSection,
      visibility: {
        mode: 'restricted',
        departmentIds: [deptId],
        years,
        hostelTypes: [],
        hostelBlockIds: [],
        allowedUserIds: [],
        excludedUserIds: [],
      },
      createdAt,
      createdBy: 'admin-academics',
    });
  }

  function slug(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  // 3. Department General Groups
  for (const dept of departments) {
    addDeptGroup(`grp_${dept.id}_all`, `${dept.name} All Years`, dept.id, [], 'general');
    for (const yr of [1, 2, 3, 4]) {
      addDeptGroup(
        `grp_${dept.id}_yr${yr}_general`,
        `${dept.name} Year ${yr} General`,
        dept.id,
        [yr],
        'general'
      );
    }
  }

  // 4. Core & Elective Subjects
  const subjectMatrix: Record<string, Record<number, { core: string[]; elective: string[] }>> = {
    dept_cse: {
      1: {
        core: ['Chemistry', 'Physics', 'Calculus', 'Technical English', 'Python'],
        elective: ['Urban Development'],
      },
      2: {
        core: ['Java', 'DSA', 'DAA', 'CAO', 'TOC'],
        elective: ['Global Warming'],
      },
      3: {
        core: ['OS', 'CN', 'DBMS', 'AWS', 'AI'],
        elective: ['Macro Economics'],
      },
      4: {
        core: ['Cryptography', 'Compiler Design', 'Digital Image', 'Predictive Analytics'],
        elective: ['Indian Constitution'],
      },
    },
    dept_mech: {
      1: {
        core: [
          'Engineering Mechanics',
          'Physics',
          'Calculus',
          'Technical English',
          'Engineering Graphics',
        ],
        elective: ['Urban Development'],
      },
      2: {
        core: [
          'Thermodynamics',
          'Strength of Materials',
          'Fluid Mechanics',
          'Manufacturing Processes',
          'Kinematics of Machinery',
        ],
        elective: ['Global Warming'],
      },
      3: {
        core: [
          'Heat & Mass Transfer',
          'Machine Design',
          'Dynamics of Machinery',
          'CAD/CAM',
          'Metrology & Measurements',
        ],
        elective: ['Macro Economics'],
      },
      4: {
        core: [
          'Automobile Engineering',
          'Refrigeration & HVAC',
          'Finite Element Analysis',
          'Operations Research',
        ],
        elective: ['Indian Constitution'],
      },
    },
  };

  for (const [deptId, years] of Object.entries(subjectMatrix)) {
    for (const [yrStr, lists] of Object.entries(years)) {
      const yr = Number(yrStr);
      for (const name of lists.core) {
        addDeptGroup(`grp_${deptId}_yr${yr}_core_${slug(name)}`, name, deptId, [yr], 'core');
      }
      for (const name of lists.elective) {
        addDeptGroup(
          `grp_${deptId}_yr${yr}_elec_${slug(name)}`,
          name,
          deptId,
          [yr],
          'elective'
        );
      }
    }
  }

  // 5. Realistic Sample Messages
  const mkMsg = (
    roomId: string,
    idx: number,
    sender: User,
    text: string,
    minutesAgo: number
  ): Message => ({
    id: `msg_seed_${roomId}_${idx}`,
    roomId,
    senderId: sender.id,
    senderName: sender.name,
    text,
    createdAt: minsAgo(minutesAgo),
    deliveredTo: [sender.id],
    readBy: [sender.id],
  });

  const lead = BUILT_IN_ADMINS[0];
  const acad = BUILT_IN_ADMINS[1];
  const place = BUILT_IN_ADMINS[2];
  const aarav = DEMO_STUDENTS[0];
  const diya = DEMO_STUDENTS[1];
  const rohan = DEMO_STUDENTS[2];
  const meera = DEMO_STUDENTS[3];

  const messagesByRoom: Record<string, Message[]> = {
    grp_general_chat: [
      mkMsg('grp_general_chat', 1, lead, 'Welcome to Campus Hub! Everything is now organized by Department, Year, and Hostel Block.', 180),
      mkMsg('grp_general_chat', 2, aarav, 'Love how clean this is — no more hunting for WhatsApp invite links!', 120),
      mkMsg('grp_general_chat', 3, diya, 'Quick question: library stays open till 9 PM this week, right?', 45),
    ],
    grp_placements: [
      mkMsg('grp_placements', 1, place, '*Placement Drive Update:* Summer Internship & Full-Time portal opens Monday at 10:00 AM.', 240),
      mkMsg('grp_placements', 2, place, 'Updated eligibility PDF and 2025-26 stats are pinned in the department announcements.', 95),
    ],
    grp_dept_cse_all: [
      mkMsg('grp_dept_cse_all', 1, acad, 'Welcome all CSE Years 1–4! Use this room for department-wide events & hackathon updates.', 300),
      mkMsg('grp_dept_cse_all', 2, meera, 'Senior mentors are happy to review resumes for the upcoming tech fest.', 80),
    ],
    grp_dept_cse_yr2_general: [
      mkMsg('grp_dept_cse_yr2_general', 1, aarav, 'Anyone got the updated timetable PDF for CSE Year 2?', 65),
      mkMsg('grp_dept_cse_yr2_general', 2, acad, 'Uploaded to the lab notice board — OS & DBMS stay in Semester 5.', 35),
    ],
    grp_dept_cse_yr2_core_java: [
      mkMsg('grp_dept_cse_yr2_core_java', 1, acad, 'Lab 4 submission on Collections & Streams is due Friday 5 PM.', 190),
      mkMsg('grp_dept_cse_yr2_core_java', 2, aarav, 'Thanks! Should we push it as a single Maven project?', 52),
    ],
    grp_dept_cse_yr2_core_dsa: [
      mkMsg('grp_dept_cse_yr2_core_dsa', 1, acad, 'Practice set on Dynamic Programming & Graphs is live now.', 140),
      mkMsg('grp_dept_cse_yr2_core_dsa', 2, aarav, 'Starting a study group tonight at 8 PM in the reading hall.', 28),
    ],
    grp_dept_mech_yr3_general: [
      mkMsg('grp_dept_mech_yr3_general', 1, rohan, 'CAD/CAM workshop batch list is out — check your roll numbers before 9 AM.', 110),
      mkMsg('grp_dept_mech_yr3_general', 2, acad, 'Remember safety boots for the Metrology lab tomorrow.', 60),
    ],
    grp_block_mens_a_cleaning: [
      mkMsg('grp_block_mens_a_cleaning', 1, lead, "Men's Block A floor cleaning runs 8:00–10:30 AM daily. Log any missed rooms here.", 150),
      mkMsg('grp_block_mens_a_cleaning', 2, aarav, '2nd floor corridor (near Room 214) needs sweeping today please.', 22),
    ],
    grp_block_mens_a_warden: [
      mkMsg('grp_block_mens_a_warden', 1, lead, "Men's Block A Warden Desk: Night attendance closes sharply at 10:00 PM.", 210),
      mkMsg('grp_block_mens_a_warden', 2, aarav, 'Submitted weekend outpass request on the portal.', 18),
    ],
    grp_block_womens_a_cleaning: [
      mkMsg('grp_block_womens_a_cleaning', 1, lead, "Women's Block A housekeeping runs 7:30–10:00 AM daily. Report requests with room number.", 165),
      mkMsg('grp_block_womens_a_cleaning', 2, diya, 'Water cooler area on 1st floor needs a quick mop — thanks!', 14),
    ],
    grp_block_womens_a_warden: [
      mkMsg('grp_block_womens_a_warden', 1, lead, "Women's Block A Warden Desk: Parcel collection open 5:00–7:30 PM at the front gate.", 225),
      mkMsg('grp_block_womens_a_warden', 2, diya, 'Noted, thank you ma’am!', 9),
    ],
  };

  return {
    users: [...BUILT_IN_ADMINS, ...DEMO_STUDENTS],
    currentUser: null,
    departments,
    hostelBlocks,
    folders: [],
    groups,
    messagesByRoom,
    dms: [],
    queries: [],
    moderationQueue: [],
    bannedUsers: [],
    joinRequests: [],
    auditLogs: [],
    pinsByUser: {},
    recentlyViewedByUser: {},
    visitCountsByUser: {},
    privacyByUser: {},
    roomPrefsByUser: {},
  };
}
