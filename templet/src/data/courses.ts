export interface Course {
  id: number;
  title: string;
  category: string;
  badgeClass: string;
  price: string;
  rating: number;
  studentsCount: string;
  image: string;
  link?: string;
}

export const bestSellingCourses: Course[] = [
  {
    id: 1,
    title: "Machine Learning A-Z™",
    category: "DESIGN",
    badgeClass: "bg_1",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images.jpg",
    link: "#",
  },
  {
    id: 2,
    title: "Web Development",
    category: "Developments",
    badgeClass: "bg_2",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_1.jpg",
    link: "#",
  },
  {
    id: 3,
    title: "Python Programming",
    category: "Business",
    badgeClass: "bg_3",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_2.jpg",
    link: "#",
  },
  {
    id: 4,
    title: "Digital Marketing Course",
    category: "Marketing",
    badgeClass: "bg_4",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_3.jpg",
    link: "#",
  },
  {
    id: 5,
    title: "Master/Teacher Program",
    category: "IT & Software",
    badgeClass: "bg_5",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_4.jpg",
    link: "#",
  },
  {
    id: 6,
    title: "Foundation Stock Trading",
    category: "Music",
    badgeClass: "bg_6",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_5.jpg",
    link: "#",
  },
  {
    id: 7,
    title: "Financial Modeling",
    category: "Marketing",
    badgeClass: "bg_7",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_6.jpg",
    link: "#",
  },
  {
    id: 8,
    title: "The Python Mega Course",
    category: "Health & Fitness",
    badgeClass: "bg_8",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_7.jpg",
    link: "#",
  },
];

export const recentCourses: Course[] = [
  {
    id: 1,
    title: "The Python Mega Course: Build 10 Real World Applications",
    category: "Design",
    badgeClass: "bg_1",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_8.jpg",
    link: "#",
  },
  {
    id: 2,
    title: "Facebook Ads & Facebook Marketing MASTERY 2021 Cours...",
    category: "IT & Software",
    badgeClass: "bg_5",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_9.jpg",
    link: "#",
  },
  {
    id: 3,
    title: "2021 Complete Python Bootcamp From Zero to Hero in Python",
    category: "Developments",
    badgeClass: "bg_2",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_8.jpg",
    link: "#",
  },
  {
    id: 4,
    title: "2021 Complete Python Bootcamp From Zero to Hero in Python",
    category: "Developments",
    badgeClass: "bg_2",
    price: "$57",
    rating: 5.0,
    studentsCount: "265.7K",
    image: "/img/Course_Images_9.jpg",
    link: "#",
  },
];
