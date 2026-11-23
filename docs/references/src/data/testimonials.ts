export interface Testimonial {
  id: number;
  name: string;
  role: string;
  review: string;
  image: string;
  rating: number;
}

export const testimonialsData: Testimonial[] = [
  {
    id: 1,
    name: "Mitchel Watson",
    role: "UI/UX Design",
    review:
      "It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release.",
    image: "/img/testi/1.jpg",
    rating: 5,
  },
  {
    id: 2,
    name: "Jessica Brown",
    role: "UI/UX Design",
    review:
      "It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release.",
    image: "/img/testi/2.jpg",
    rating: 5,
  },
  {
    id: 3,
    name: "Asle Rose",
    role: "UI/UX Design",
    review:
      "It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release.",
    image: "/img/testi/3.jpg",
    rating: 5,
  },
];
