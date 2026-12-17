export const obtenerFechaHoraElSalvador = () => {
  const ahora = new Date();
  const salvadorTime = new Date(ahora.getTime() - (6 * 60 * 60 * 1000));

  return {
    fechaEmision: salvadorTime.toISOString().split("T")[0],
    horaEmision: salvadorTime.toISOString().split("T")[1].slice(0, 8),
  };
};

export const resolverFechaHoraEmision = (seleccion = {}) => {
  const actual = obtenerFechaHoraElSalvador();
  if (!seleccion.modificado) return actual;

  const fechaEmision = seleccion.fechaEmision?.split("T")[0];
  const horaEmision = seleccion.horaEmision;
  if (!fechaEmision || !horaEmision) {
    throw new Error("Debe seleccionar la fecha y hora de emisión");
  }

  if (
    fechaEmision > actual.fechaEmision ||
    (fechaEmision === actual.fechaEmision && horaEmision > actual.horaEmision)
  ) {
    throw new Error("La fecha y hora de emisión no pueden estar en el futuro");
  }

  return { fechaEmision, horaEmision };
};
