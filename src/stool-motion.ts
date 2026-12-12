import * as THREE from "three";
import type { Product } from "./store";

export type StoolInteraction = {
  state: "preparing" | "steady" | "shaking" | "toppling" | "collapsing" | "fallen" | "collapsed";
  shakes: number;
  physical?: boolean;
  edge?: "left" | "right" | "front" | "back";
  target?: number;
};

// An illustrative furniture gag: bounded, deterministic animation, not physics.
export function createStoolMotion(
  stool: THREE.Group,
  condition: Product["condition"],
  onChange: (interaction: StoolInteraction) => void,
  reducedMotion = false,
  toppleOnly = false,
) {
  const origin = stool.position.clone();
  const rotation = stool.rotation.clone();
  const threshold =
    condition === "Extra rickety" ? 4 : condition === "Less rickety" ? 9 : 6;
  const pieces = stool.children
    .filter((child): child is THREE.Mesh => child instanceof THREE.Mesh)
    .map((object, index) => {
      object.geometry.computeBoundingBox();
      const position = object.position.clone();
      const quaternion = object.quaternion.clone();
      const fallenQuaternion = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.3 + Math.sin(index * 2.7) * 0.25)
        .multiply(quaternion);
      const bounds = object.geometry.boundingBox!.clone().applyMatrix4(
        new THREE.Matrix4().compose(new THREE.Vector3(), fallenQuaternion, object.scale),
      );
      const fallenPosition = new THREE.Vector3(
        position.x + Math.sin(index * 2.4) * 0.34,
        0.02 - origin.y - bounds.min.y,
        position.z + Math.cos(index * 2.4) * 0.28,
      );
      return {
        object, position, quaternion, fallenPosition, fallenQuaternion,
        delay: (index % 5) * 0.035,
      };
    });
  let interaction: StoolInteraction = { state: "steady", shakes: 0 };
  let started = 0;
  const publish = (state: StoolInteraction["state"], shakes = interaction.shakes) => {
    interaction = { state, shakes };
    onChange(interaction);
  };
  const restoreRoot = () => {
    stool.position.copy(origin);
    stool.rotation.copy(rotation);
  };
  return {
    shake(now: number) {
      if (!["steady", "shaking"].includes(interaction.state)) return;
      restoreRoot();
      started = now;
      const shakes = interaction.shakes + 1;
      publish(
        shakes >= threshold
          ? condition === "Extra rickety" && !toppleOnly ? "collapsing" : "toppling"
          : "shaking",
        shakes,
      );
    },
    tick(now: number) {
      const elapsed = Math.max(0, now - started);
      if (interaction.state === "shaking") {
        const t = Math.min(1, elapsed / (reducedMotion ? 120 : 620));
        const wave = Math.sin(t * Math.PI * 7) * (1 - t) ** 2;
        const amplitude = reducedMotion
          ? 0.008 : 0.045 + interaction.shakes * 0.013;
        stool.rotation.z = rotation.z + wave * amplitude;
        stool.rotation.x = rotation.x + wave * amplitude * 0.5;
        stool.position.x = origin.x + wave * amplitude * 0.16;
        if (t === 1) {
          restoreRoot();
          publish("steady");
        }
        return t < 1;
      }
      if (interaction.state === "toppling") {
        const t = Math.min(1, elapsed / (reducedMotion ? 160 : 1000));
        const fall = t * t * (3 - 2 * t);
        stool.rotation.z = rotation.z - fall * Math.PI / 2;
        stool.position.x = origin.x + fall * 0.36;
        stool.position.y = origin.y;
        // Keep the lowest visible part on the rug throughout the tumble.
        const bounds = new THREE.Box3().setFromObject(stool, true);
        stool.position.y += 0.02 - bounds.min.y;
        if (t === 1) publish("fallen");
        return t < 1;
      }
      if (interaction.state === "collapsing") {
        const t = elapsed / (reducedMotion ? 160 : 1100);
        for (const piece of pieces) {
          const drop = THREE.MathUtils.clamp((t - piece.delay) / (1 - piece.delay), 0, 1);
          piece.object.position.lerpVectors(piece.position, piece.fallenPosition, drop * drop);
          piece.object.quaternion.slerpQuaternions(piece.quaternion, piece.fallenQuaternion, drop);
        }
        if (t >= 1) publish("collapsed");
        return t < 1;
      }
      return false;
    },
    reset() {
      restoreRoot();
      for (const piece of pieces) {
        piece.object.position.copy(piece.position);
        piece.object.quaternion.copy(piece.quaternion);
      }
      publish("steady", 0);
    },
  };
}
