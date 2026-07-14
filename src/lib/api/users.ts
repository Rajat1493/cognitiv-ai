interface GetReviewersAndApproversRequest {
  blueprintId: string;
}

// TODO: Replace with real User type once we have it available in the API and use union for role instead of string
export interface User {
  id: string;
  name: string;
  role: string;
  avatarUrl?: string;
  jobTitle?: string;
}

interface GetReviewersAndApproversResponse {
  users: User[];
}

const MOCK_REVIEWERS_AND_APPROVERS_RESPONSE: GetReviewersAndApproversResponse = {
  users: [
    {
      id: '1',
      name: 'Alice Johnson',
      role: 'Reviewer',
      avatarUrl: 'https://cdn.auth0.com/avatars/aj.png',
      jobTitle: 'Bioinformatics Scientist',
    },
    {
      id: '2',
      name: 'Bob Smith',
      role: 'Approver',
      avatarUrl: 'https://cdn.auth0.com/avatars/bs.png',
      jobTitle: 'Principal Investigator',
    },
    {
      id: '3',
      name: 'Clara Becker',
      role: 'Reviewer',
      jobTitle: 'QA Scientist',
    },
    {
      id: '4',
      name: 'David Müller',
      role: 'Approver',
      jobTitle: 'Blueprint Architect',
    },
    {
      id: '5',
      name: 'Elena Schmidt',
      role: 'Reviewer',
    },
    {
      id: '6',
      name: 'Frank Johnson',
      role: 'Approver',
      avatarUrl: 'https://cdn.auth0.com/avatars/fw.png',
    },
    {
      id: '7',
      name: 'Grace Lee',
      role: 'Reviewer',
      jobTitle: 'Ontology Specialist',
    },
    {
      id: '8',
      name: 'Hannah Fischer',
      role: 'Approver',
      avatarUrl: 'https://cdn.auth0.com/avatars/hf.png',
    },
  ],
};

export function getReviewersAndApprovers(
  request: GetReviewersAndApproversRequest,
): Promise<GetReviewersAndApproversResponse> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(MOCK_REVIEWERS_AND_APPROVERS_RESPONSE);
    }, 1000);
  });
}
