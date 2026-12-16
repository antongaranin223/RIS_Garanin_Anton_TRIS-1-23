// Учебные справочники из backend/Data/ReferenceData.cs.
export const users = [
  { id: 1, login: 'ivanov', fullName: 'Иванов А. П.', role: 'Foreman' },
  { id: 2, login: 'kuznetsov', fullName: 'Кузнецов Д. В.', role: 'Mechanic' },
  { id: 3, login: 'orlov', fullName: 'Орлов Е. Н.', role: 'ShopChief' },
  { id: 4, login: 'smirnov', fullName: 'Смирнов О. Л.', role: 'Foreman' },
  { id: 5, login: 'petrov', fullName: 'Петров С. И.', role: 'Fitter' },
  { id: 6, login: 'sidorov', fullName: 'Сидоров В. А.', role: 'Fitter' },
]

export const equipment = [
  { id: 1, inventoryNumber: 'ИНВ-04501', name: 'Токарный станок 16К20', areaId: 1, areaName: 'Токарный участок' },
  { id: 2, inventoryNumber: 'ИНВ-04502', name: 'Кран-балка 5 т, пролёт 1', areaId: 3, areaName: 'Сборочный участок' },
  { id: 3, inventoryNumber: 'ИНВ-04512', name: 'Токарный станок с ЧПУ 16А20Ф3', areaId: 1, areaName: 'Токарный участок' },
  { id: 4, inventoryNumber: 'ИНВ-04513', name: 'Токарный станок с ЧПУ 16А20Ф3', areaId: 1, areaName: 'Токарный участок' },
  { id: 5, inventoryNumber: 'ИНВ-04520', name: 'Фрезерный станок 6Р82', areaId: 2, areaName: 'Фрезерный участок' },
  { id: 6, inventoryNumber: 'ИНВ-04521', name: 'Вертикально-фрезерный станок с ЧПУ', areaId: 2, areaName: 'Фрезерный участок' },
  { id: 7, inventoryNumber: 'ИНВ-04530', name: 'Гидравлический пресс П6324', areaId: 3, areaName: 'Сборочный участок' },
  { id: 8, inventoryNumber: 'ИНВ-04531', name: 'Кривошипный пресс КД2128', areaId: 3, areaName: 'Сборочный участок' },
  { id: 9, inventoryNumber: 'ИНВ-04540', name: 'Кран-балка 3,2 т, пролёт 2', areaId: 3, areaName: 'Сборочный участок' },
  { id: 10, inventoryNumber: 'ИНВ-04550', name: 'Сверлильный станок 2Н135', areaId: 2, areaName: 'Фрезерный участок' },
  { id: 11, inventoryNumber: 'ИНВ-04560', name: 'Шлифовальный станок 3Е711', areaId: 2, areaName: 'Фрезерный участок' },
  { id: 12, inventoryNumber: 'ИНВ-04570', name: 'Компрессор винтовой ВК-20', areaId: 3, areaName: 'Сборочный участок' },
]
