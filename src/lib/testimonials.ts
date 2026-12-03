export interface Testimonial {
  name: string;
  place: string;
  rating: number;
  title: string;
  quote: string;
  product: string;
  hue: number;
  story?: string;
}

export const TESTIMONIALS: Testimonial[] = [
  { name: "Ananya Iyer", place: "Bengaluru, India", rating: 5, title: "Tastes exactly like Ammamma's", quote: "One spoon and I was eight years old again, sitting on her verandah in Rajahmundry. The crunch, the mustard heat — perfect.", product: "Heritage Aam Achaar", hue: 38 },
  { name: "Rohan Mehta", place: "London, UK", rating: 5, title: "Arrived perfectly sealed", quote: "Ordered to London expecting leaks. The cloth-tied jar arrived pristine and the Avakaya is gloriously fiery.", product: "Fiery Avakaya", hue: 4 },
  { name: "Priya & Sam", place: "Toronto, Canada", rating: 5, title: "Our Sunday ritual", quote: "Parathas, dahi and Aamora chunda every Sunday. Our kids now fight over the last spoon.", product: "Sun-Cooked Chunda", hue: 46 },
  { name: "Chef Kabir Anand", place: "Mumbai, India", rating: 5, title: "Now on our tasting menu", quote: "We serve Aamora with our bajra roti course. Guests ask for the jar every single night.", product: "Heritage Aam Achaar", hue: 20, story: "Success story · Served at a 40-cover fine-dining kitchen" },
  { name: "Meera Krishnan", place: "Dubai, UAE", rating: 5, title: "The subscription is genius", quote: "A fresh jar every month, 15% off, and I never run out. Absolute game-changer for a busy mom.", product: "Monthly subscription", hue: 120 },
  { name: "Dev Patel", place: "San Jose, USA", rating: 4, title: "Gift box blew everyone away", quote: "Sent the Heirloom Gift Box to my in-laws. They called the next day just to ask where it came from.", product: "Heirloom Gift Box", hue: 0, story: "Success story · 120 gift boxes for a family wedding" },
];
