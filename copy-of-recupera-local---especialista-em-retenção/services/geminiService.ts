
import { GoogleGenAI, Type } from "@google/genai";
import { Niche } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateStrategicMessages = async (niche: Niche) => {
  const prompt = `Você é um especialista em retenção de clientes B2B para o nicho ${niche}. 
  O objetivo é reativar clientes inativos e aumentar o LTV.
  Gere mensagens de WhatsApp estratégicas, curtas e humanizadas para:
  Grupo A (Clientes de Alto Valor / VIPs), Grupo B (Frequência Média), Grupo C (Clientes Esporádicos).
  
  Para cada grupo, crie as seguintes mensagens:
  1. Reaproximação (saudade/lembrança amigável)
  2. Benefício (oferta irresistível)
  3. Urgência (escassez temporal)
  4. Follow-up (lembrete amigável)
  
  E também crie uma SEQUÊNCIA DE RECUPERAÇÃO INTENSIVA:
  - Dia 1: Campanha inicial (impacto)
  - Dia 3: Follow-up estratégico
  - Dia 7: Última tentativa (urgência máxima)
  
  Linguagem profissional porém próxima. Use o tom de um dono de negócio local.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            grupo: { type: Type.STRING },
            descricao: { type: Type.STRING },
            mensagens: {
              type: Type.OBJECT,
              properties: {
                reaproximacao: { type: Type.STRING },
                beneficio: { type: Type.STRING },
                urgencia: { type: Type.STRING },
                followUp: { type: Type.STRING },
                intensiva_dia1: { type: Type.STRING },
                intensiva_dia3: { type: Type.STRING },
                intensiva_dia7: { type: Type.STRING }
              },
              required: ['reaproximacao', 'beneficio', 'urgencia', 'followUp', 'intensiva_dia1', 'intensiva_dia3', 'intensiva_dia7']
            }
          },
          required: ['grupo', 'descricao', 'mensagens']
        }
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Erro ao processar JSON do Gemini", e);
    return [];
  }
};
