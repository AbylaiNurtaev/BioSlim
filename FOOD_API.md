# 🍽️ Food Analysis API

## Endpoint
```
POST /food/analyze
```

## Input
```json
{
  "image": "base64_string_without_prefix"
}
```

**Headers:**
- `Authorization: Bearer {token}`
- `Content-Type: application/json`

## Output
```json
{
  "success": true,
  "data": {
    "foodAnalysis": {
      "identifiedFood": "string",
      "portionSize": "string",
      "nutritionFactsPerPortion": {
        "calories": "280",
        "protein": "8",
        "carbs": "15",
        "fat": "22",
        "fiber": "5",
        "sugar": "8",
        "sodium": "650",
        "cholesterol": "25"
      },
      "nutritionFactsPer100g": {...},
      "additionalNotes": ["string"]
    }
  }
}
```

## Errors
- `413` - Image too large (increase server limit)
- `400` - Invalid image
- `401` - Unauthorized

## Features
✅ Camera/Gallery support
✅ Auto-compression (512px, quality 0.3)
✅ Scanning animation with food preview
✅ Full nutrition breakdown

