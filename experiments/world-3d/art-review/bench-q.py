"""Freeze the existing Radeon benchmark's battle camera during a matched scene run."""
import argparse
from pathlib import Path
import sys

from review import HERE, read_probe


def main():
    parser=argparse.ArgumentParser(add_help=False)
    parser.add_argument("--probe",type=Path,default=HERE.parent/"m15b-local"/"bench.py")
    args,bench_args=parser.parse_known_args()
    probe=read_probe(args.probe)
    move=probe.camera

    def camera(page,far):
        page.bring_to_front()
        view=move(page,far)
        page.evaluate("""view=>{
          const s=HonroApp.scene;
          s.storyTween=s.storyFrame=s.goalFocus=null;
          s.manual=true;
          s.placeCamera(view.cx,view.cy,view.zoom);
          // Test only. Keep later story framing from replacing the comparison view.
          s.placeCamera=()=>{};
        }""",view)
        return view

    probe.camera=camera
    sys.argv=[sys.argv[0],*bench_args]
    probe.main()


if __name__=="__main__":
    main()
