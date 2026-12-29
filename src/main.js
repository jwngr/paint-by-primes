import "./style.css";
import { mountAnimals } from "./animals";
import { mountStudio } from "./studio";
import { mountGallery } from "./gallery";

mountAnimals();
const openImage = mountStudio();
mountGallery(openImage);
