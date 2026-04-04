export const example = [
    {
      "name": "User",
      "properties": [
        {
          "name": "name",
          "type": "String",
          "reference": "",
          "required": true,
          "unique": true,
          "minLength": 2,
          "maxLength": 8,
          "match": "asdfghj",
          "default": "4",
          "enum": [
            "1",
            "2",
            "3",
            "4"
          ],
          "isArray": true,
          "min": 0
        },
        {
          "name": "numbwe",
          "type": "Number",
          "reference": "",
          "required": true,
          "unique": true,
          "min": 0,
          "max": 45,
          "default": "r",
          "enum": [
            "e",
            "r",
            "t",
            "y"
          ]
        },
        {
          "name": "Date",
          "type": "Date",
          "reference": "",
          "required": true,
          "isArray": true,
          "min": 0
        },
        {
          "name": "bool",
          "type": "Boolean",
          "reference": "",
          "required": true,
          "default": ""
        },
        {
          "name": "Produxt",
          "type": "ObjectId",
          "reference": "Product",
          "required": true,
          "unique": true,
          "default": "",
          "enum": [
            ""
          ]
        }
      ],
      "options": {
        "timestamps": true
      }
    },
    {
      "name": "Product",
      "properties": [
        {
          "name": "productId",
          "type": "String",
          "reference": ""
        }
      ],
      "options": {
        "timestamps": true
      }
    }
  ]