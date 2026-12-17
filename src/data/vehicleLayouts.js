export const vehicleLayouts = {
  /*
   * ============================================================
   * STANDARD BUS
   * ============================================================
   *
   * 35 seats
   *
   * Normal rows:
   *
   *   01  02     03  04
   *   05  06     07  08
   *   ...
   *   29  30     31  32
   *
   * Rear row:
   *
   *   33  34  35
   *
   * The rear row is rendered as a full 5-column row by CSS.
   */

  bus: {
    totalSeats: 35,

    rows: [
      [{ type: "door" }, null, null, 1, 2],

      [3, 4, null, 5, 6],
      [7, 8, null, 9, 10],
      [11, 12, null, 13, 14],
      [15, 16, null, 17, 18],
      [19, 20, null, 21, 22],
      [23, 24, null, 25, 26],
      [27, 28, null, 29, 30],

      // Rear bench — five seats
      [31, 32, 33, 34, 35],
    ],
  },

  /*
   * ============================================================
   * HIACE
   * ============================================================
   *
   * Hiace layout used earlier in this session.
   */

  hiace: {
    totalSeats: 15,

    rows: [
      [
        { type: "seat", value: 1 },
        { type: "seat", value: 2 },
        null,
        { type: "driver" },
      ],

      [
        { type: "door" },
        { type: "seat", value: 3 },
        { type: "seat", value: 4 },
        { type: "seat", value: 5 },
      ],

      [
        { type: "seat", value: 6 },
        null,
        { type: "seat", value: 7 },
        { type: "seat", value: 8 },
      ],

      [
        { type: "seat", value: 9 },
        null,
        { type: "seat", value: 10 },
        { type: "seat", value: 11 },
      ],

      [
        { type: "seat", value: 12 },
        { type: "seat", value: 13 },
        { type: "seat", value: 14 },
        { type: "seat", value: 15 },
      ],
    ],
  },
};
