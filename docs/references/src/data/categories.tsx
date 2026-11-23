import React from "react";

export interface Category {
  id: number;
  title: string;
  coursesCount: string;
  bgClass: string;
  icon: React.ReactNode;
}

export const categoriesData: Category[] = [
  {
    id: 1,
    title: "Label",
    coursesCount: "63,476 Courses",
    bgClass: "ct_bg_1",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M25 6H7C6.86868 6 6.73864 6.02586 6.61732 6.07612C6.49599 6.12637 6.38575 6.20003 6.29289 6.29289C6.20003 6.38575 6.12637 6.49599 6.07612 6.61732C6.02586 6.73864 6 6.86868 6 7V25C6 25.1313 6.02586 25.2614 6.07612 25.3827C6.12637 25.504 6.20003 25.6143 6.29289 25.7071C6.38575 25.8 6.49599 25.8736 6.61732 25.9239C6.73864 25.9741 6.86868 26 7 26H25C25.1313 26 25.2614 25.9741 25.3827 25.9239C25.504 25.8736 25.6143 25.8 25.7071 25.7071C25.8 25.6143 25.8736 25.504 25.9239 25.3827C25.9741 25.2614 26 25.1313 26 25V7C26 6.86868 25.9741 6.73864 25.9239 6.61732C25.8736 6.49599 25.8 6.38575 25.7071 6.29289C25.6143 6.20003 25.504 6.12637 25.3827 6.07612C25.2614 6.02586 25.1313 6 25 6ZM19.5 19.5H12.5V12.5H19.5V19.5Z" fill="#0d6efd"/>
        <path d="M19.5 12.5H12.5V19.5H19.5V12.5Z" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M25 6H7C6.44772 6 6 6.44772 6 7V25C6 25.5523 6.44772 26 7 26H25C25.5523 26 26 25.5523 26 25V7C26 6.44772 25.5523 6 25 6Z" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M26 13H29" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M26 19H29" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 13H6" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 19H6" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19 26V29" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M13 26V29" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19 3V6" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M13 3V6" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 2,
    title: "Business",
    coursesCount: "52,822 Courses",
    bgClass: "ct_bg_2",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M25 19.1077L20.4004 23.7073C20.2783 23.8294 20.1266 23.9178 19.9602 23.9639C19.7938 24.01 19.6182 24.0122 19.4507 23.9703L12.2061 22.1592C12.0702 22.1252 11.943 22.0631 11.8326 21.9768L5 16.6339L9.0718 8.9737L15.4868 7.1035C15.716 7.0367 15.9614 7.05406 16.1789 7.15246L20.5 9.10766H17.9142C17.7829 9.10766 17.6529 9.13353 17.5315 9.18379C17.4102 9.23404 17.3 9.3077 17.2071 9.40056L12.3153 14.2924C12.214 14.3937 12.1356 14.5156 12.0855 14.6498C12.0354 14.784 12.0148 14.9274 12.0249 15.0704C12.0351 15.2133 12.0758 15.3523 12.1444 15.4781C12.213 15.6039 12.3078 15.7135 12.4224 15.7995L13.1 16.3077C13.7924 16.827 14.6345 17.1077 15.5 17.1077C16.3655 17.1077 17.2076 16.827 17.9 16.3077L19.5 15.1077L25 19.1077Z" fill="#23bd33"/>
        <path d="M30.0897 15.2231L27 16.7679L23 9.10768L26.1212 7.5471C26.3557 7.42986 26.6268 7.40939 26.8763 7.4901C27.1257 7.57082 27.3335 7.74626 27.4548 7.97866L30.5289 13.8658C30.5904 13.9835 30.6278 14.1123 30.639 14.2446C30.6501 14.377 30.6348 14.5102 30.5939 14.6365C30.553 14.7629 30.4874 14.8798 30.4008 14.9805C30.3143 15.0812 30.2085 15.1637 30.0897 15.2231V15.2231Z" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5.00004 16.634L1.91033 15.0891C1.79155 15.0297 1.68579 14.9473 1.59922 14.8466C1.51265 14.7459 1.447 14.6289 1.40612 14.5026C1.36523 14.3762 1.34992 14.243 1.36108 14.1107C1.37224 13.9783 1.40965 13.8495 1.47112 13.7318L4.54523 7.84469C4.66658 7.6123 4.87435 7.43685 5.12378 7.35613C5.37322 7.27541 5.64438 7.29588 5.87887 7.41313L9.00004 8.97371L5.00004 16.634Z" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M27 16.7679L25 19.1077L20.4004 23.7073C20.2783 23.8294 20.1266 23.9178 19.9602 23.9639C19.7938 24.01 19.6182 24.0123 19.4507 23.9704L12.2061 22.1592C12.0702 22.1252 11.943 22.0631 11.8326 21.9768L5 16.634" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M25 19.1077L19.5 15.1077L17.9 16.3077C17.2076 16.827 16.3655 17.1077 15.5 17.1077C14.6345 17.1077 13.7924 16.827 13.1 16.3077L12.4224 15.7995C12.3078 15.7136 12.213 15.604 12.1444 15.4782C12.0758 15.3524 12.0351 15.2133 12.0249 15.0704C12.0148 14.9275 12.0354 14.7841 12.0855 14.6499C12.1356 14.5156 12.214 14.3937 12.3153 14.2924L17.2071 9.40062C17.3 9.30776 17.4102 9.2341 17.5315 9.18385C17.6528 9.13359 17.7829 9.10773 17.9142 9.10773H23" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M9.07166 8.97369L15.4867 7.1035C15.7158 7.0367 15.9613 7.05406 16.1788 7.15246L20.4999 9.10767" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M14 26.6077L10.2326 25.6658C10.0797 25.6276 9.938 25.5538 9.81907 25.4504L7 23" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 3,
    title: "Accounting",
    coursesCount: "33,841 Courses",
    bgClass: "ct_bg_3",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M2.99933 12.1065H28.9993L29.0001 24C29.0001 24.2652 28.8947 24.5195 28.7072 24.7071C28.5196 24.8946 28.2653 25 28.0001 25H4.00006C3.73484 25 3.48049 24.8946 3.29295 24.7071C3.10542 24.5195 3.00006 24.2652 3.00006 24L2.99933 12.1065Z" fill="#fd8e1f"/>
        <path d="M28 7H4C3.44772 7 3 7.44772 3 8V24C3 24.5523 3.44772 25 4 25H28C28.5523 25 29 24.5523 29 24V8C29 7.44772 28.5523 7 28 7Z" stroke="#fd8e1f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M20.9994 21H24.9994" stroke="#fd8e1f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M14.9993 21H16.9993" stroke="#fd8e1f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M2.99933 12.1065H28.9993" stroke="#fd8e1f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 4,
    title: "IT & Software",
    coursesCount: "22,649 Courses",
    bgClass: "ct_bg_4",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M27 13H5V19H27V13Z" fill="#dc3545"/>
        <path d="M5 27V5" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 7H21V13" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M27 13H5V19H27V13Z" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M17 19V25H5" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 5,
    title: "Development",
    coursesCount: "20,126 Courses",
    bgClass: "ct_bg_4",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M5.99121 16H25.9912V18.5C25.9912 21.1522 24.9376 23.6957 23.0623 25.5711C21.1869 27.4464 18.6434 28.5 15.9912 28.5C13.339 28.5 10.7955 27.4464 8.92014 25.5711C7.04478 23.6957 5.99121 21.1522 5.99121 18.5V16Z" fill="white"/>
        <path d="M25.9912 18.5C25.9912 21.1522 24.9376 23.6957 23.0623 25.5711C21.1869 27.4464 18.6434 28.5 15.9912 28.5C13.339 28.5 10.7955 27.4464 8.92014 25.5711C7.04478 23.6957 5.99121 21.1522 5.99121 18.5V13.5C5.99121 10.8478 7.04478 8.3043 8.92014 6.42893C10.7955 4.55357 13.339 3.5 15.9912 3.5C18.6434 3.5 21.1869 4.55357 23.0623 6.42893C24.9376 8.3043 25.9912 10.8478 25.9912 13.5V18.5Z" stroke="#E34444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M25.9912 16H5.99121" stroke="#E34444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19.9912 11.5C19.9912 11.7761 19.7674 12 19.4912 12C19.2151 12 18.9912 11.7761 18.9912 11.5C18.9912 11.2239 19.2151 11 19.4912 11C19.7674 11 19.9912 11.2239 19.9912 11.5Z" fill="white" stroke="#E34444" strokeWidth="2"/>
        <path d="M12.9912 11.5C12.9912 11.7761 12.7674 12 12.4912 12C12.2151 12 11.9912 11.7761 11.9912 11.5C11.9912 11.2239 12.2151 11 12.4912 11C12.7674 11 12.9912 11.2239 12.9912 11.5Z" fill="white" stroke="#E34444" strokeWidth="2"/>
        <path d="M6.99121 3.5L9.53049 5.867" stroke="#E34444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M24.9913 3.5L22.452 5.86708" stroke="#E34444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 6,
    title: "Office Productivity",
    coursesCount: "13,932 Courses",
    bgClass: "ct_bg_3",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M4 26V7C4 6.73478 4.10536 6.48043 4.29289 6.29289C4.48043 6.10536 4.73478 6 5 6H27C27.2652 6 27.5196 6.10536 27.7071 6.29289C27.8946 6.48043 28 6.73478 28 7V26L24 24L20 26L16 24L12 26L8 24L4 26Z" fill="#1D2026"/>
        <path d="M9.5 13H22.5" stroke="#1D2026" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M9.5 17H22.5" stroke="#1D2026" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4 26V7C4 6.73478 4.10536 6.48043 4.29289 6.29289C4.48043 6.10536 4.73478 6 5 6H27C27.2652 6 27.5196 6.10536 27.7071 6.29289C27.8946 6.48043 28 6.73478 28 7V26L24 24L20 26L16 24L12 26L8 24L4 26Z" stroke="#1D2026" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 7,
    title: "Marketing",
    coursesCount: "12,068 Courses",
    bgClass: "ct_bg_1",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M5.27933 5.37337C5.13029 5.32991 4.97318 5.32173 4.82044 5.3495C4.6677 5.37728 4.52352 5.44023 4.39933 5.53337C4.27513 5.62652 4.17433 5.74731 4.1049 5.88616C4.03547 6.02502 3.99933 6.17813 3.99933 6.33337V23.6667C3.99933 23.822 4.03547 23.9751 4.1049 24.1139C4.17433 24.2528 4.27513 24.3736 4.39933 24.4667C4.52352 24.5599 4.6677 24.6228 4.82044 24.6506C4.97318 24.6783 5.13029 24.6702 5.27933 24.6267L17.0001 21.2082V8.79192L5.27933 5.37337Z" fill="#564FFD"/>
        <path d="M3.99933 6.33337V23.6667C3.99933 23.822 4.03547 23.9751 4.1049 24.1139C4.17433 24.2528 4.27513 24.3736 4.39933 24.4667C4.52352 24.5599 4.6677 24.6228 4.82044 24.6506C4.97318 24.6783 5.13029 24.6702 5.27933 24.6267L27.2793 18.21C27.487 18.1495 27.6695 18.0231 27.7993 17.85C27.9291 17.6769 27.9993 17.4664 27.9993 17.25V12.75C27.9993 12.5337 27.9291 12.3231 27.7993 12.15C27.6695 11.9769 27.487 11.8506 27.2793 11.79L5.27933 5.37337C5.13029 5.32991 4.97318 5.32173 4.82044 5.3495C4.6677 5.37728 4.52352 5.44023 4.39933 5.53337C4.27513 5.62652 4.17433 5.74731 4.1049 5.88616C4.03547 6.02502 3.99933 6.17813 3.99933 6.33337V6.33337Z" stroke="#564FFD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M23 19.4581V24C23 24.2652 22.8946 24.5196 22.7071 24.7071C22.5196 24.8946 22.2652 25 22 25H18C17.7348 25 17.4804 24.8946 17.2929 24.7071C17.1054 24.5196 17 24.2652 17 24V8.79187" stroke="#564FFD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 8,
    title: "Photography",
    coursesCount: "6,196 Courses",
    bgClass: "ct_bg_2",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M26 8H21.9993L19.9993 5H11.9993L9.99927 8H6C5.46957 8 4.96086 8.21071 4.58579 8.58579C4.21071 8.96086 4 9.46957 4 10V24C4 24.5304 4.21071 25.0391 4.58579 25.4142C4.96086 25.7893 5.46957 26 6 26H26C26.5304 26 27.0391 25.7893 27.4142 25.4142C27.7893 25.0391 28 24.5304 28 24V10C28 9.46957 27.7893 8.96086 27.4142 8.58579C27.0391 8.21071 26.5304 8 26 8V8ZM16 21C15.11 21 14.24 20.7361 13.4999 20.2416C12.7599 19.7471 12.1831 19.0443 11.8425 18.2221C11.5019 17.3998 11.4128 16.495 11.5865 15.6221C11.7601 14.7492 12.1887 13.9474 12.818 13.318C13.4474 12.6887 14.2492 12.2601 15.1221 12.0865C15.995 11.9128 16.8998 12.0019 17.7221 12.3425C18.5443 12.6831 19.2471 13.2599 19.7416 13.9999C20.2361 14.74 20.5 15.61 20.5 16.5C20.5 17.6935 20.0259 18.8381 19.182 19.682C18.3381 20.5259 17.1935 21 16 21V21Z" fill="#23bd33"/>
        <path d="M26 26H6C5.46957 26 4.96086 25.7893 4.58579 25.4142C4.21071 25.0391 4 24.5304 4 24V10C4 9.46957 4.21071 8.96086 4.58579 8.58579C4.96086 8.21071 5.46957 8 6 8H9.99927L11.9993 5H19.9993L21.9993 8H26C26.5304 8 27.0391 8.21071 27.4142 8.58579C27.7893 8.96086 28 9.46957 28 10V24C28 24.5304 27.7893 25.0391 27.4142 25.4142C27.7893 25.7893 26.5304 26 26 26Z" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M16 21C18.4853 21 20.5 18.9853 20.5 16.5C20.5 14.0147 18.4853 12 16 12C13.5147 12 11.5 14.0147 11.5 16.5C11.5 18.9853 13.5147 21 16 21Z" stroke="#23bd33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 9,
    title: "Lifestyle",
    coursesCount: "2,736 Courses",
    bgClass: "ct_bg_1",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M4.13848 9.32715C4.04778 9.48098 3.99997 9.6563 4 9.83487V22.1652C4 22.3426 4.04721 22.5169 4.13679 22.67C4.22637 22.8232 4.35509 22.9498 4.50974 23.0368L15.5097 29.2243C15.6594 29.3085 15.8283 29.3527 16 29.3527L16.0013 29.3527L16.1186 16L4.1385 9.32717L4.13848 9.32715Z" fill="#0d6efd"/>
        <path d="M28 22.1651V9.83484C28 9.6574 27.9528 9.48316 27.8632 9.32999C27.7736 9.17683 27.6449 9.05025 27.4903 8.96326L16.4903 2.77576C16.3406 2.69157 16.1717 2.64734 16 2.64734C15.8283 2.64734 15.6594 2.69157 15.5097 2.77576L4.50974 8.96326C4.35509 9.05025 4.22637 9.17683 4.13679 9.32999C4.04721 9.48316 4 9.6574 4 9.83484V22.1651C4 22.3426 4.04721 22.5168 4.13679 22.67C4.22637 22.8232 4.35509 22.9497 4.50974 23.0367L15.5097 29.2242C15.6594 29.3084 15.8283 29.3526 16 29.3526C16.1717 29.3526 16.3406 29.3084 16.4903 29.2242L27.4903 23.0367C27.6449 22.9497 27.7736 22.8232 27.8632 22.67C27.9528 22.5168 28 22.3426 28 22.1651Z" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M22.1278 19.0639V12.5639L10 5.875" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M27.8621 9.3284L16.1186 16L4.13843 9.32715" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M16.1186 16L16.0013 29.3527" stroke="#0d6efd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 10,
    title: "Design",
    coursesCount: "2,600 Courses",
    bgClass: "ct_bg_2",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M27.001 9H5.00098C4.44869 9 4.00098 9.44772 4.00098 10V26C4.00098 26.5523 4.44869 27 5.00098 27H27.001C27.5533 27 28.001 26.5523 28.001 26V10C28.001 9.44772 27.5533 9 27.001 9Z" fill="#23BD33"/>
        <path d="M16 14.5V21.5" stroke="#23BD33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19.5 18H12.5" stroke="#23BD33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M27.001 9H5.00098C4.44869 9 4.00098 9.44772 4.00098 10V26C4.00098 26.5523 4.44869 27 5.00098 27H27.001C27.5533 27 28.001 26.5523 28.001 26V10C28.001 9.44772 27.5533 9 27.001 9Z" stroke="#23BD33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M21 9V7C21 6.46957 20.7893 5.96086 20.4142 5.58579C20.0391 5.21071 19.5304 5 19 5H13C12.4696 5 11.9609 5.21071 11.5858 5.58579C11.2107 5.96086 11 6.46957 11 7V9" stroke="#23BD33" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 11,
    title: "Health & Fitness",
    coursesCount: "1,678 Courses",
    bgClass: "ct_bg_3",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M15.0008 7.00037L7.5412 9.79773C7.37689 9.85933 7.23168 9.9631 7.12017 10.0986C7.00866 10.2341 6.93476 10.3965 6.90592 10.5696L4.00079 28.0004L21.4315 25.0952C21.6046 25.0664 21.7671 24.9925 21.9026 24.881C22.0381 24.7695 22.1418 24.6243 22.2034 24.46L25.0008 17.0004L15.0008 7.00037ZM14.5001 19.9999C14.0056 19.9999 13.5223 19.8533 13.1111 19.5786C12.7 19.3039 12.3796 18.9135 12.1904 18.4566C12.0011 17.9998 11.9516 17.4972 12.0481 17.0122C12.1446 16.5273 12.3827 16.0818 12.7323 15.7322C13.0819 15.3825 13.5274 15.1444 14.0123 15.048C14.4973 14.9515 15 15.001 15.4568 15.1902C15.9136 15.3795 16.304 15.6999 16.5787 16.111C16.8534 16.5221 17.0001 17.0055 17.0001 17.4999C17.0001 17.8282 16.9354 18.1533 16.8098 18.4566C16.6841 18.76 16.5 19.0356 16.2678 19.2677C16.0357 19.4999 15.7601 19.684 15.4568 19.8096C15.1535 19.9353 14.8284 19.9999 14.5001 19.9999Z" fill="#FF6636"/>
        <path d="M14.5 20C15.8807 20 17 18.8807 17 17.5C17 16.1193 15.8807 15 14.5 15C13.1193 15 12 16.1193 12 17.5C12 18.8807 13.1193 20 14.5 20Z" stroke="#FF6636" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4.00067 28.0004L12.7322 19.2677" stroke="#FF6636" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4.00067 28.0005L21.4314 25.0954C21.6045 25.0665 21.7669 24.9926 21.9024 24.8811C22.0379 24.7696 22.1417 24.6244 22.2033 24.4601L25.0007 17.0005L15.0007 7.00049L7.54106 9.79785C7.37675 9.85946 7.23155 9.96323 7.12004 10.0987C7.00853 10.2342 6.93464 10.3967 6.90579 10.5698L4.00067 28.0005Z" stroke="#FF6636" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M25.0007 17.0005L28.2936 13.7076C28.3864 13.6147 28.4601 13.5045 28.5103 13.3831C28.5606 13.2618 28.5865 13.1318 28.5865 13.0005C28.5865 12.8691 28.5606 12.7391 28.5103 12.6178C28.4601 12.4964 28.3864 12.3862 28.2936 12.2934L19.7078 3.70757C19.5202 3.52003 19.2659 3.41467 19.0007 3.41467C18.7355 3.41467 18.4811 3.52003 18.2936 3.70757L15.0007 7.00046" stroke="#FF6636" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 12,
    title: "Music",
    coursesCount: "959 Courses",
    bgClass: "ct_bg_4",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path opacity="0.2" d="M27.001 9H5.00098C4.44869 9 4.00098 9.44772 4.00098 10V26C4.00098 26.5523 4.44869 27 5.00098 27H27.001C27.5533 27 28.001 26.5523 28.001 26V10C28.001 9.44772 27.5533 9 27.001 9Z" fill="#dc3545"/>
        <path d="M16 14.5V21.5" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M19.5 18H12.5" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M27.001 9H5.00098C4.44869 9 4.00098 9.44772 4.00098 10V26C4.00098 26.5523 4.44869 27 5.00098 27H27.001C27.5533 27 28.001 26.5523 28.001 26V10C28.001 9.44772 27.5533 9 27.001 9Z" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M21 9V7C21 6.46957 20.7893 5.96086 20.4142 5.58579C20.0391 5.21071 19.5304 5 19 5H13C12.4696 5 11.9609 5.21071 11.5858 5.58579C11.2107 5.96086 11 6.46957 11 7V9" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
];
