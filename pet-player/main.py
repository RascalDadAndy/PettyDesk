# pet-player/main.py
from __future__ import annotations
import sys
from pathlib import Path
from pet_player import PetPlayer


def main() -> None:
    pet_zip = None
    if len(sys.argv) > 1:
        candidate = Path(sys.argv[1])
        if candidate.exists():
            pet_zip = str(candidate.resolve())
    if not pet_zip:
        sample = Path(__file__).parent / "sample_pet.zip"
        if sample.exists():
            pet_zip = str(sample.resolve())
        else:
            print("No pet.zip found. Generating sample_pet.zip...")
            from sample_pet import generate_sample
            generate_sample(sample)
            pet_zip = str(sample.resolve())
    app = PetPlayer(pet_zip)
    app.run()


if __name__ == "__main__":
    main()
