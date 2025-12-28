
import { GoogleGenAI, Type } from "@google/genai";
import { Medicine } from "../types";

// Always use the named parameter and assume API_KEY is provided in the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const medicineSchema = {
  type: Type.OBJECT,
  properties: {
    issueDate: {
      type: Type.STRING,
      description: "วันที่เบิกยาจากมุมขวาบนของใบเบิกยา (เช่น 26 ธันวาคม 2566)",
    },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          productCode: { type: Type.STRING, description: "รหัสสินค้า" },
          name: { type: Type.STRING, description: "ชื่อยา" },
          quantity: { type: Type.NUMBER, description: "จำนวน" },
          unit: { type: Type.STRING, description: "หน่วย" },
          lotNumber: { type: Type.STRING, description: "เลขล็อต (LOT)" },
          expiryDate: { type: Type.STRING, description: "วันหมดอายุ (เช่น 10 มิ.ย. 70)" },
        },
        required: ["productCode", "name", "expiryDate"]
      }
    }
  },
  required: ["items"]
};

export const extractMedicineFromImage = async (base64Image: string): Promise<{ issueDate: string, items: Medicine[] }> => {
  try {
    // Use ai.models.generateContent directly with model name and configuration.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/jpeg' } },
          { text: "Extract medicine disbursement data from this image. Look for the issue date (วันที่เบิกยา) at the top right. Extract the table contents: code, name, quantity, unit, lot, and expiry date. Return in the specified JSON format." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: medicineSchema,
      }
    });

    // Access .text property directly as per SDK guidelines.
    const result = JSON.parse(response.text || '{}');
    const issueDate = result.issueDate || '';
    
    const items: Medicine[] = (result.items || []).map((item: any) => ({
      id: Math.random().toString(36).substr(2, 9),
      issueDate: issueDate,
      productCode: item.productCode || '',
      name: item.name || '',
      quantity: item.quantity || 0,
      unit: item.unit || '',
      lotNumber: item.lotNumber || '',
      expiryDate: item.expiryDate || '',
    }));

    return { issueDate, items };
  } catch (error) {
    console.error("Error extracting data:", error);
    throw error;
  }
};
