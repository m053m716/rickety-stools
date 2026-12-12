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

export type SceneControls = Pick<RoomController, "rotate" | "zoom" | "reset">;
export type SceneStatus = "loading" | "ready" | "unsupported";

const StoolScene = forwardRef<
  SceneControls,
  { options: RoomOptions; onStatus: (status: SceneStatus) => void }
>(function StoolScene({ options, onStatus }, forwardedRef) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<RoomController | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useImperativeHandle(
    forwardedRef,
    () => ({
      rotate: (direction) => controller.current?.rotate(direction),
      zoom: (direction) => controller.current?.zoom(direction),
      reset: () => controller.current?.reset(),
    }),
    [],
  );
  useEffect(() => {
    if (!host.current) return;
    try {
      controller.current = createRoomRenderer(host.current);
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
  }, [onStatus]);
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
