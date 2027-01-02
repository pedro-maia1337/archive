/** As entrevistas entram no índice com este tema, que também serve de filtro para ver só elas. */
export const TEMA_ENTREVISTA = 'entrevista';

/** Sem título próprio, o índice usa quem entrevistou: o entrevistado já aparece na coluna do autor. */
export const tituloDaEntrevista = (e: { titulo: string; entrevistador: string }) =>
  e.titulo || (e.entrevistador ? `Entrevista a ${e.entrevistador}` : 'Entrevista');
