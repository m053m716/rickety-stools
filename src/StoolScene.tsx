import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  createRoomRenderer,
  type RoomController,
  type RoomOptions,
} from "./room-scene";
import type { StoolInteraction } from "./stool-motion";

export type SceneControls = Pick<RoomController, "rotate" | "zoom" | "reset" | "shake">;
export type SceneStatus = "loading" | "ready" | "unsupported";

const StoolScene = forwardRef<
  SceneControls,
  { options: RoomOptions; onStatus: (status: SceneStatus) => void; onInteraction: (interaction: StoolInteraction) => void }
>(function StoolScene({ options, onStatus, onInteraction }, forwardedRef) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<RoomController | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useImperativeHandle(
    forwardedRef,
    () => ({
      rotate: (direction) => controller.current?.rotate(direction),
      zoom: (direction) => controller.current?.zoom(direction),
      reset: () => controller.current?.reset(),
      shake: () => controller.current?.shake(),
    }),
    [],
  );
  useEffect(() => {
    if (!host.current) return;
    try {
      controller.current = createRoomRenderer(host.current, onInteraction);
      setUnavailable(false);
      onStatus("ready");
    } catch {
      setUnavailable(true);
      onStatus("unsupported");
    }
    return () => {
      controller.current?.dispose();
      controller.current = null;
    };
  }, [onStatus, onInteraction]);
  useEffect(() => {
    controller.current?.update(options);
  }, [options]);
  return (
    <>
      <div className="room-webgl" ref={host} />
      {unavailable && (
        <div className="room-fallback" role="status">
          <strong>A little imagination still works.</strong>
          <span>
            3D preview isn’t available in this browser. You can still choose
            your stool, setting, and complimentary rope below.
          </span>
        </div>
      )}
    </>
  );
});
export default StoolScene;
