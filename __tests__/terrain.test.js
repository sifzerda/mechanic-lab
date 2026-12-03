// __tests__/terrain.test.js

import { describe, it, expect } from "vitest";
import { getTerrainHeight, getHillHeight, getTerrainGradient, getTerrainSlope, getRoughHeight, isInsideArea } from "../src/environment/terrainHeight";
import { createTerrainGeometry, createSurfaceGeometry } from "../src/environment/terrainGeometry";
import { TERRAIN_CONFIG } from "../src/environment/terrainConfig";

const [gentleHill, steepHill] = TERRAIN_CONFIG.hills;

describe("Terrain height", () => {
    it("provides flat ground at the vehicle spawn", () => {
        expect(getTerrainHeight(0, 20)).toBeCloseTo(0);
    });

    it("uses the configured gentle hill height", () => {
        expect(getTerrainHeight(gentleHill.x, gentleHill.z)).toBeCloseTo(gentleHill.height);
    });

    it("uses the configured steep hill height", () => {
        expect(getTerrainHeight(steepHill.x, steepHill.z)).toBeCloseTo(steepHill.height);
    });

    it("returns zero outside a hill", () => {
        expect(getHillHeight(95, 95, gentleHill)).toBe(0);
    });

    it("returns zero at a hill boundary", () => {
        expect(getHillHeight(gentleHill.x, gentleHill.z + gentleHill.radiusZ, gentleHill)).toBeCloseTo(0);
    });

    it("provides a smooth hill crest", () => {
        const gradient = getTerrainGradient(gentleHill.x, gentleHill.z);

        expect(gradient.x).toBeCloseTo(0);
        expect(gradient.z).toBeCloseTo(0);
    });

    it("produces a steeper gradient on the second hill", () => {
        const gentleSlope = getTerrainSlope(gentleHill.x, gentleHill.z + gentleHill.radiusZ / 2);

        const steepSlope = getTerrainSlope(steepHill.x, steepHill.z + steepHill.radiusZ / 2);

        expect(steepSlope).toBeGreaterThan(gentleSlope);
    });
});

describe("Rough testing surface", () => {
    const area = TERRAIN_CONFIG.roughArea;

    it("identifies points inside the rough area", () => {
        expect(isInsideArea(area.x, area.z, area)).toBe(true);
    });

    it("does not generate bumps outside the rough area", () => {
        expect(getRoughHeight(0, 0)).toBe(0);
    });

    it("returns to zero at the rough area boundary", () => {
        expect(getRoughHeight(area.x + area.width / 2, area.z)).toBeCloseTo(0);
    });

    it("keeps bumps within the configured amplitude", () => {
        for (let x = -5; x <= 5; x++) {
            for (let z = -5; z <= 5; z++) {
                const height = getRoughHeight(area.x + x, area.z + z);

                expect(Math.abs(height)).toBeLessThanOrEqual(area.amplitude + 0.00001);
            }
        }
    });
});

describe("Terrain geometry", () => {
    it("creates the expected number of vertices", () => {
        const geometry = createTerrainGeometry();
        const expected = (TERRAIN_CONFIG.resolution + 1) ** 2;

        expect(geometry.attributes.position.count).toBe(expected);

        geometry.dispose();
    });

    it("creates matching terrain vertices", () => {
        const geometry = createTerrainGeometry();
        const positions = geometry.attributes.position;

        for (let index = 0; index < positions.count; index += 100) {
            const x = positions.getX(index);
            const y = positions.getY(index);
            const z = positions.getZ(index);

            expect(y).toBeCloseTo(getTerrainHeight(x, z), 4);
        }

        geometry.dispose();
    });

    it("creates indexed terrain triangles", () => {
        const geometry = createTerrainGeometry();

        expect(geometry.index.count).toBe(TERRAIN_CONFIG.resolution ** 2 * 6);

        geometry.dispose();
    });

    it("creates a conforming road surface", () => {
        const offset = 0.035;

        const geometry = createSurfaceGeometry({
            width: 14,
            length: 184,
            offset,
        });

        const positions = geometry.attributes.position;

        for (let index = 0; index < positions.count; index += 20) {
            const x = positions.getX(index);
            const y = positions.getY(index);
            const z = positions.getZ(index);

            expect(y).toBeCloseTo(getTerrainHeight(x, z) + offset, 4);
        }

        geometry.dispose();
    });
});