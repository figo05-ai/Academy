export interface NavSubItem {
  title: string;
  href: string;
}

export interface NavItem {
  title: string;
  href: string;
  children?: NavSubItem[];
}

export const navigationItems: NavItem[] = [
  {
    title: "Home",
    href: "/",
  },
  {
    title: "Pages",
    href: "#",
    children: [
      { title: "Category", href: "/category" },
      { title: "Student Dashboard", href: "/student-dashboard" },
      { title: "Student Instructor", href: "/student-instructor" },
      { title: "Student Messages", href: "/student-messages" },
      { title: "Sign Up", href: "/signup" },
      { title: "Sign In", href: "/signin" },
      { title: "404 Page", href: "/404" },
    ],
  },
  {
    title: "Course",
    href: "#",
    children: [
      { title: "Single Course", href: "/single-course" },
      { title: "Course List", href: "/course-list" },
      { title: "Course List Filter", href: "/course-list-filter" },
      { title: "Student Course", href: "/student-course" },
    ],
  },
  {
    title: "Shop",
    href: "#",
    children: [
      { title: "Checkout", href: "/checkout" },
    ],
  },
  {
    title: "Contact",
    href: "/contact",
  },
];
