import "fake-indexeddb/auto";
import { changerLangue } from "../src/langue";

// Les textes attendus dans ces tests sont en français ; jsdom se présente en anglais.
changerLangue("fr");
