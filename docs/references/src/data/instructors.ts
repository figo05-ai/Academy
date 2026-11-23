export interface Instructor {
  id: number;
  name: string;
  role: string;
  rating: number;
  studentsCount: string;
  image: string;
  socials: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    twitter?: string;
  };
}

export const instructorsData: Instructor[] = [
  {
    id: 1,
    name: "Devon Lane",
    role: "Senior Developer",
    rating: 4.6,
    studentsCount: "854",
    image: "/img/instractor1.jpg",
    socials: {
      facebook: "#",
      instagram: "#",
      linkedin: "#",
      twitter: "#",
    },
  },
  {
    id: 2,
    name: "Darrell Steward",
    role: "Digital Product Designer",
    rating: 4.9,
    studentsCount: "451,444",
    image: "/img/instractor2.jpg",
    socials: {
      facebook: "#",
      instagram: "#",
      linkedin: "#",
      twitter: "#",
    },
  },
  {
    id: 3,
    name: "Jane Cooper",
    role: "UI/UX Designer",
    rating: 4.8,
    studentsCount: "435,671",
    image: "/img/instractor3.jpg",
    socials: {
      facebook: "#",
      instagram: "#",
      linkedin: "#",
      twitter: "#",
    },
  },
  {
    id: 4,
    name: "Albert Flores",
    role: "Adobe Instructor",
    rating: 4.7,
    studentsCount: "511,123",
    image: "/img/instractor4.jpg",
    socials: {
      facebook: "#",
      instagram: "#",
      linkedin: "#",
      twitter: "#",
    },
  },
];
